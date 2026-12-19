#!/usr/bin/env python3
"""中間CAのCRLとOCSP応答を時刻付きで保存する。

CRLは中間CAが発行する全失効証明書を列挙するため、失効件数の推移を
観測するのに向いている。OCSPは特定のリーフ証明書の状態だけを返す。
このスクリプトは両方を取得し、CRLの署名検証、前回スナップショットとの
シリアル差分、プローブ証明書のOCSP結果を記録する。

依存: Python 3.11+, requests, cryptography
使い方:
    python3 analysis/revocation-observation/collect.py
    python3 analysis/revocation-observation/collect.py --no-probes
    python3 analysis/revocation-observation/collect.py --refresh-probes
"""
from __future__ import annotations

import argparse
import csv
import gzip
import hashlib
import json
import socket
import ssl
import sys
import time
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import requests
from cryptography import x509
from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec, padding, rsa
from cryptography.x509 import ocsp

ROOT = Path(__file__).resolve().parent
CAS_PATH = ROOT / "cas.json"
PROBES_PATH = ROOT / "probes.json"
SNAPSHOTS_DIR = ROOT / "snapshots"
PROBES_DIR = ROOT / "probes"
HISTORY_DIR = ROOT / "history"
USER_AGENT = "chek-certificate-secom-revoke-revocation-observation/1.0"
JST = timezone(timedelta(hours=9))
HEADER_KEYS = (
    "date",
    "last-modified",
    "etag",
    "cache-control",
    "age",
    "x-cache",
    "via",
    "content-type",
    "content-length",
    "server",
)
CRL_HISTORY_FIELDS = [
    "snapshot_id",
    "observed_at_utc",
    "brand",
    "ca_slug",
    "ca_cn",
    "crl_this_update_utc",
    "crl_next_update_utc",
    "revoked_count",
    "revoked_since_cutoff",
    "revoked_today_jst",
    "new_serials",
    "removed_serials",
    "crl_sha256",
]
OCSP_HISTORY_FIELDS = [
    "snapshot_id",
    "observed_at_utc",
    "host",
    "ca_slug",
    "ca_cn",
    "serial_hex",
    "not_before_utc",
    "not_after_utc",
    "crl_listed",
    "crl_revocation_time_utc",
    "ocsp_status",
    "ocsp_revocation_time_utc",
    "ocsp_this_update_utc",
    "ocsp_next_update_utc",
    "ocsp_signature_valid",
    "ocsp_signer_authorized",
    "ocsp_http_status",
]


def iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def jst(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    return dt.astimezone(JST).strftime("%Y-%m-%d %H:%M:%S JST")


def jst_time(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    return dt.astimezone(JST).strftime("%H:%M:%S")


def name_cn(name: x509.Name) -> str | None:
    values = name.get_attributes_for_oid(x509.NameOID.COMMON_NAME)
    return values[0].value if values else None


def cert_cn(cert: x509.Certificate) -> str | None:
    return name_cn(cert.subject)


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def gzip_write(path: Path, data: bytes) -> None:
    path.write_bytes(gzip.compress(data, compresslevel=9, mtime=0))


def selected_headers(response: requests.Response) -> dict[str, str]:
    result: dict[str, str] = {}
    for key in HEADER_KEYS:
        value = response.headers.get(key)
        if value is not None:
            result[key] = value
    return result


def get_with_timing(
    session: requests.Session, url: str, timeout: int
) -> tuple[requests.Response, float]:
    started = time.monotonic()
    response = session.get(url, timeout=timeout)
    elapsed_ms = round((time.monotonic() - started) * 1000)
    return response, elapsed_ms


def verify_signature(
    public_key: Any, signature: bytes, data: bytes, hash_algorithm: Any
) -> None:
    if isinstance(public_key, rsa.RSAPublicKey):
        try:
            public_key.verify(signature, data, padding.PKCS1v15(), hash_algorithm)
        except InvalidSignature:
            public_key.verify(
                signature,
                data,
                padding.PSS(
                    mgf=padding.MGF1(hash_algorithm),
                    salt_length=padding.PSS.MAX_LENGTH,
                ),
                hash_algorithm,
            )
    elif isinstance(public_key, ec.EllipticCurvePublicKey):
        public_key.verify(signature, data, ec.ECDSA(hash_algorithm))
    else:
        raise ValueError(f"unsupported OCSP signer key type: {type(public_key).__name__}")


def verify_ocsp_response(
    response: ocsp.OCSPResponse, issuer: x509.Certificate
) -> tuple[bool, bool, str | None, str | None]:
    """Return (signature_valid, signer_authorized, signer_subject, error)."""
    signer = response.certificates[0] if response.certificates else issuer
    signer_subject = signer.subject.rfc4514_string()
    signature_valid = False
    signer_authorized = False
    error: str | None = None
    try:
        verify_signature(
            signer.public_key(),
            response.signature,
            response.tbs_response_bytes,
            response.signature_hash_algorithm,
        )
        signature_valid = True
    except Exception as exc:  # noqa: BLE001 - record the verification failure
        error = f"signature: {exc}"
        return signature_valid, signer_authorized, signer_subject, error

    if signer == issuer:
        signer_authorized = True
        return signature_valid, signer_authorized, signer_subject, None

    try:
        signer.verify_directly_issued_by(issuer)
        try:
            eku = signer.extensions.get_extension_for_class(
                x509.ExtendedKeyUsage
            ).value
            signer_authorized = x509.oid.ExtendedKeyUsageOID.OCSP_SIGNING in eku
            if not signer_authorized:
                error = "responder certificate lacks id-kp-OCSPSigning"
        except x509.ExtensionNotFound:
            error = "responder certificate has no extendedKeyUsage"
    except Exception as exc:  # noqa: BLE001
        error = f"responder certificate chain: {exc}"
    return signature_valid, signer_authorized, signer_subject, error


def crl_reason(entry: x509.RevokedCertificate) -> str | None:
    try:
        reason = entry.extensions.get_extension_for_class(x509.CRLReason).value
        return reason.reason.name
    except Exception:  # noqa: BLE001 - reason is optional
        return None


def fetch_leaf_der(host: str, timeout: int) -> bytes:
    # 失効済み・期限切れの証明書でも観測できるよう、検証は行わずに取得する。
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    context.check_hostname = False
    context.verify_mode = ssl.CERT_NONE
    with socket.create_connection((host, 443), timeout=timeout) as sock:
        with context.wrap_socket(sock, server_hostname=host) as tls:
            return tls.getpeercert(binary_form=True)


def find_previous_snapshot(current: str) -> Path | None:
    candidates = []
    if SNAPSHOTS_DIR.exists():
        for path in SNAPSHOTS_DIR.iterdir():
            if (
                path.is_dir()
                and path.name != current
                and (path / "manifest.json").is_file()
                and path.name < current
            ):
                candidates.append(path)
    return max(candidates, key=lambda p: p.name) if candidates else None


def load_previous_crl(previous: Path | None, slug: str) -> x509.CertificateRevocationList | None:
    if previous is None:
        return None
    path = previous / "crls" / f"{slug}.crl.gz"
    if not path.is_file():
        return None
    try:
        return x509.load_der_x509_crl(gzip.decompress(path.read_bytes()))
    except Exception:  # noqa: BLE001 - a damaged old snapshot is not fatal
        return None


def append_csv(path: Path, fields: list[str], rows: list[dict[str, Any]]) -> None:
    if not rows:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    is_new = not path.exists()
    with path.open("a", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
        if is_new:
            writer.writeheader()
        writer.writerows(rows)


def collect_crl(
    session: requests.Session,
    ca: dict[str, str],
    snapshot_dir: Path,
    previous: Path | None,
    observed_at: datetime,
    timeout: int,
) -> tuple[dict[str, Any], x509.CertificateRevocationList | None, x509.Certificate | None, dict[int, x509.RevokedCertificate]]:
    slug = ca["slug"]
    result: dict[str, Any] = {
        "slug": slug,
        "cn": ca["cn"],
        "brand": ca["brand"],
        "cutoff_utc": ca["cutoff_utc"],
        "crl_url": ca["crl_url"],
        "ocsp_url": ca.get("ocsp_url"),
        "issuer_url": ca["issuer_url"],
        "error": None,
    }

    try:
        response, crl_elapsed_ms = get_with_timing(session, ca["crl_url"], timeout)
        result["http"] = {
            "status_code": response.status_code,
            "elapsed_ms": crl_elapsed_ms,
            "headers": selected_headers(response),
        }
        response.raise_for_status()
    except Exception as exc:  # noqa: BLE001 - keep collecting other CAs
        result["error"] = f"CRL download: {exc}"
        return result, None, None, {}

    crl_bytes = response.content
    crl = x509.load_der_x509_crl(crl_bytes)
    gzip_write(snapshot_dir / "crls" / f"{slug}.crl.gz", crl_bytes)
    result["crl"] = {
        "sha256": sha256_hex(crl_bytes),
        "bytes": len(crl_bytes),
    }

    try:
        issuer_response, issuer_elapsed_ms = get_with_timing(session, ca["issuer_url"], timeout)
        issuer_response.raise_for_status()
        issuer = x509.load_der_x509_certificate(issuer_response.content)
        (snapshot_dir / "issuers" / f"{slug}.der").write_bytes(issuer_response.content)
        result["issuer"] = {
            "subject": issuer.subject.rfc4514_string(),
            "sha256": sha256_hex(issuer_response.content),
            "http": {
                "status_code": issuer_response.status_code,
                "elapsed_ms": issuer_elapsed_ms,
                "headers": selected_headers(issuer_response),
            },
        }
    except Exception as exc:  # noqa: BLE001
        result.pop("crl", None)
        result["error"] = f"issuer certificate: {exc}"
        return result, None, None, {}

    if cert_cn(issuer) != ca["cn"]:
        result.pop("crl", None)
        result["error"] = (
            f"issuer CN mismatch: expected {ca['cn']!r}, got {cert_cn(issuer)!r}"
        )
        return result, None, None, {}

    signature_valid = False
    signature_error = None
    try:
        signature_valid = crl.is_signature_valid(issuer.public_key())
    except Exception as exc:  # noqa: BLE001
        signature_error = str(exc)

    revoked_entries = list(crl)
    revoked_by_serial = {entry.serial_number: entry for entry in revoked_entries}
    cutoff = datetime.fromisoformat(ca["cutoff_utc"].replace("Z", "+00:00"))
    today_jst = observed_at.astimezone(JST).date()

    by_jst_date = Counter(
        entry.revocation_date_utc.astimezone(JST).date().isoformat()
        for entry in revoked_entries
    )
    today_entries = [
        entry
        for entry in revoked_entries
        if entry.revocation_date_utc.astimezone(JST).date() == today_jst
    ]
    today_times = sorted(entry.revocation_date_utc for entry in today_entries)

    previous_crl = load_previous_crl(previous, slug)
    new_serial_count = 0
    removed_serial_count = 0
    baseline = previous_crl is None
    new_entries: list[x509.RevokedCertificate] = []
    if previous_crl is not None:
        previous_serials = {entry.serial_number for entry in previous_crl}
        current_serials = set(revoked_by_serial)
        new_serial_count = len(current_serials - previous_serials)
        removed_serial_count = len(previous_serials - current_serials)
        new_entries = sorted(
            (revoked_by_serial[s] for s in current_serials - previous_serials),
            key=lambda e: e.revocation_date_utc,
        )

    new_file: str | None = None
    if new_entries:
        new_file_path = snapshot_dir / "new-revocations" / f"{slug}.tsv"
        with new_file_path.open("w", encoding="utf-8") as handle:
            handle.write("serial_hex\trevocation_time_utc\treason\n")
            for entry in new_entries:
                handle.write(
                    f"{format(entry.serial_number, 'X')}\t"
                    f"{iso(entry.revocation_date_utc)}\t{crl_reason(entry) or ''}\n"
                )
        new_file = str(new_file_path.relative_to(snapshot_dir))

    result["crl"].update(
        {
            "this_update_utc": iso(crl.last_update_utc),
            "next_update_utc": iso(crl.next_update_utc),
            "this_update_jst": jst(crl.last_update_utc),
            "next_update_jst": jst(crl.next_update_utc),
            "issuer": crl.issuer.rfc4514_string(),
            "signature_valid": signature_valid,
            "signature_error": signature_error,
            "revoked_count": len(revoked_entries),
            "revoked_since_cutoff": sum(
                1
                for entry in revoked_entries
                if entry.revocation_date_utc >= cutoff
            ),
            "revoked_today_jst_count": len(today_entries),
            "revoked_today_jst_date": today_jst.isoformat(),
            "revoked_today_jst_range": {
                "first": iso(today_times[0]) if today_times else None,
                "last": iso(today_times[-1]) if today_times else None,
            },
            "revoked_by_jst_date": dict(sorted(by_jst_date.items())),
        }
    )
    result["previous_snapshot"] = {
        "snapshot": previous.name if previous else None,
        "baseline": baseline,
        "new_serials": new_serial_count,
        "removed_serials": removed_serial_count,
        "new_revocations_file": new_file,
    }
    return result, crl, issuer, revoked_by_serial


def collect_probe(
    session: requests.Session,
    spec: dict[str, str],
    ca: dict[str, str],
    issuer: x509.Certificate,
    revoked_by_serial: dict[int, x509.RevokedCertificate],
    snapshot_dir: Path,
    observed_at: datetime,
    timeout: int,
    refresh: bool,
) -> tuple[dict[str, Any], dict[str, Any] | None]:
    host = spec["host"]
    slug = spec["ca"]
    probe_dir = PROBES_DIR / host
    leaf_path = probe_dir / "leaf.der"
    issuer_path = probe_dir / "issuer.der"
    cutoff = datetime.fromisoformat(ca["cutoff_utc"].replace("Z", "+00:00"))

    probe: dict[str, Any] = {
        "host": host,
        "ca_slug": slug,
        "ca_cn": ca["cn"],
        "state": "skipped",
        "reason": None,
        "certificate_source": None,
        "leaf_sha256": None,
        "serial_hex": None,
        "not_before_utc": None,
        "not_after_utc": None,
    }

    try:
        if leaf_path.is_file() and not refresh:
            leaf = x509.load_der_x509_certificate(leaf_path.read_bytes())
            probe["certificate_source"] = "saved"
        else:
            leaf_der = fetch_leaf_der(host, min(timeout, 15))
            leaf = x509.load_der_x509_certificate(leaf_der)
            probe["certificate_source"] = "fetched"
    except Exception as exc:  # noqa: BLE001
        probe["reason"] = f"TLS fetch: {exc}"
        return probe, None

    if name_cn(leaf.issuer) != ca["cn"]:
        probe["reason"] = (
            f"current issuer is {name_cn(leaf.issuer)!r}, expected {ca['cn']!r}"
        )
        return probe, None

    if leaf.not_valid_before_utc >= cutoff:
        probe["reason"] = "certificate is not affected (notBefore >= cutoff)"
        return probe, None

    probe_dir.mkdir(parents=True, exist_ok=True)
    leaf_path.write_bytes(leaf.public_bytes(serialization.Encoding.DER))
    issuer_path.write_bytes(issuer.public_bytes(serialization.Encoding.DER))
    probe.update(
        {
            "state": "observed",
            "serial_hex": format(leaf.serial_number, "X"),
            "not_before_utc": iso(leaf.not_valid_before_utc),
            "not_after_utc": iso(leaf.not_valid_after_utc),
            "leaf_sha256": sha256_hex(leaf.public_bytes(serialization.Encoding.DER)),
            "leaf_file": str(leaf_path.relative_to(ROOT)),
        }
    )

    crl_entry = revoked_by_serial.get(leaf.serial_number)
    probe["crl_listed"] = crl_entry is not None
    probe["crl_revocation_time_utc"] = (
        iso(crl_entry.revocation_date_utc) if crl_entry is not None else None
    )
    probe["crl_reason"] = crl_reason(crl_entry) if crl_entry is not None else None

    ocsp_url = ca.get("ocsp_url")
    if not ocsp_url:
        probe["ocsp"] = None
        return probe, None

    ocsp_info: dict[str, Any] = {
        "url": ocsp_url,
        "http_status": None,
        "error": None,
        "response_status": None,
        "certificate_status": None,
        "revocation_time_utc": None,
        "revocation_reason": None,
        "this_update_utc": None,
        "next_update_utc": None,
        "produced_at_utc": None,
        "signature_valid": None,
        "signer_authorized": None,
        "signer_subject": None,
        "signer_error": None,
        "response_sha256": None,
        "response_file": None,
    }
    try:
        request = (
            ocsp.OCSPRequestBuilder()
            .add_certificate(leaf, issuer, hashes.SHA1())
            .build()
        )
        response = session.post(
            ocsp_url,
            data=request.public_bytes(serialization.Encoding.DER),
            headers={"Content-Type": "application/ocsp-request"},
            timeout=min(timeout, 30),
        )
        ocsp_info["http_status"] = response.status_code
        response.raise_for_status()
        ocsp_bytes = response.content
        ocsp_info["response_sha256"] = sha256_hex(ocsp_bytes)
        snapshot_ocsp_path = snapshot_dir / "ocsp" / f"{host}.der"
        snapshot_ocsp_path.write_bytes(ocsp_bytes)
        # probes/<host>/ocsp.der は最新応答のコピー。スナップショット側は不変。
        ocsp_path = probe_dir / "ocsp.der"
        ocsp_path.write_bytes(ocsp_bytes)
        ocsp_info["response_file"] = str(snapshot_ocsp_path.relative_to(ROOT))
        parsed = ocsp.load_der_ocsp_response(ocsp_bytes)
        ocsp_info["response_status"] = parsed.response_status.name
        if parsed.response_status != ocsp.OCSPResponseStatus.SUCCESSFUL:
            ocsp_info["error"] = f"OCSP response status: {parsed.response_status.name}"
        else:
            ocsp_info["certificate_status"] = parsed.certificate_status.name
            ocsp_info["revocation_time_utc"] = iso(parsed.revocation_time_utc)
            ocsp_info["revocation_reason"] = (
                parsed.revocation_reason.name if parsed.revocation_reason else None
            )
            ocsp_info["this_update_utc"] = iso(parsed.this_update_utc)
            ocsp_info["next_update_utc"] = iso(parsed.next_update_utc)
            ocsp_info["produced_at_utc"] = iso(parsed.produced_at_utc)
            sig_valid, authorized, signer_subject, signer_error = (
                verify_ocsp_response(parsed, issuer)
            )
            ocsp_info["signature_valid"] = sig_valid
            ocsp_info["signer_authorized"] = authorized
            ocsp_info["signer_subject"] = signer_subject
            ocsp_info["signer_error"] = signer_error
    except Exception as exc:  # noqa: BLE001
        ocsp_info["error"] = f"OCSP: {exc}"

    probe["ocsp"] = ocsp_info
    history_row = {
        "snapshot_id": snapshot_dir.name,
        "observed_at_utc": iso(observed_at),
        "host": host,
        "ca_slug": slug,
        "ca_cn": ca["cn"],
        "serial_hex": probe["serial_hex"],
        "not_before_utc": probe["not_before_utc"],
        "not_after_utc": probe["not_after_utc"],
        "crl_listed": probe["crl_listed"],
        "crl_revocation_time_utc": probe["crl_revocation_time_utc"],
        "ocsp_status": ocsp_info.get("certificate_status"),
        "ocsp_revocation_time_utc": ocsp_info.get("revocation_time_utc"),
        "ocsp_this_update_utc": ocsp_info.get("this_update_utc"),
        "ocsp_next_update_utc": ocsp_info.get("next_update_utc"),
        "ocsp_signature_valid": ocsp_info.get("signature_valid"),
        "ocsp_signer_authorized": ocsp_info.get("signer_authorized"),
        "ocsp_http_status": ocsp_info.get("http_status"),
    }
    return probe, history_row


def markdown_table(headers: list[str], rows: list[list[str]]) -> str:
    lines = [
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join(["---"] * len(headers)) + " |",
    ]
    lines.extend("| " + " | ".join(row) + " |" for row in rows)
    return "\n".join(lines)


def build_summary(
    snapshot_id: str,
    observed_at: datetime,
    baseline: bool,
    crls: list[dict[str, Any]],
    probes: list[dict[str, Any]],
) -> str:
    lines = [
        f"# 失効スナップショット {snapshot_id}",
        "",
        f"- 観測時刻: {jst(observed_at)} ({iso(observed_at)})",
        f"- ベースライン: {'はい（前回スナップショットなし）' if baseline else 'いいえ'}",
        "- 対象: Bugzilla 2096366 のTLS対象中間CA 13件（S/MIME用は対象外）",
        "",
        "## CRL集計",
        "",
        "CRLは中間CAが発行する全失効証明書を含む。下の「失効総数」には本件以外の失効も含む。",
        "",
    ]
    crl_rows: list[list[str]] = []
    for item in crls:
        if "crl" not in item:
            crl_rows.append(
                [
                    item["brand"],
                    item["cn"],
                    "取得失敗",
                    "—",
                    "—",
                    "—",
                    "—",
                    "—",
                ]
            )
            continue
        crl = item["crl"]
        time_range = crl["revoked_today_jst_range"]
        if time_range["first"] and time_range["last"]:
            first = datetime.fromisoformat(time_range["first"].replace("Z", "+00:00"))
            last = datetime.fromisoformat(time_range["last"].replace("Z", "+00:00"))
            time_label = f"{jst_time(first)}–{jst_time(last)}"
        else:
            time_label = "—"
        previous = item["previous_snapshot"]
        if previous["baseline"]:
            diff = "初回"
        else:
            diff = f"+{previous['new_serials']} / -{previous['removed_serials']}"
        crl_rows.append(
            [
                item["brand"],
                item["cn"],
                f"{crl['revoked_count']:,}",
                f"{crl['revoked_since_cutoff']:,}",
                f"{crl['revoked_today_jst_count']:,}",
                time_label,
                (crl["this_update_jst"] or "—").replace(" JST", ""),
                diff,
            ]
        )
    lines.append(
        markdown_table(
            [
                "ブランド",
                "中間CA",
                "失効総数",
                "11/5以降",
                "観測日(JST)失効",
                "観測日の失効時刻(JST)",
                "CRL thisUpdate(JST)",
                "前回比",
            ],
            crl_rows,
        )
    )
    lines.extend(["", "## プローブ証明書", ""])
    probe_rows: list[list[str]] = []
    for probe in probes:
        if probe["state"] != "observed":
            probe_rows.append(
                [
                    f"`{probe['host']}`",
                    probe["ca_cn"],
                    "—",
                    "—",
                    f"スキップ: {probe['reason']}",
                    "—",
                    "—",
                    "—",
                ]
            )
            continue
        crl_label = "未掲載"
        if probe.get("crl_listed"):
            crl_time = datetime.fromisoformat(
                probe["crl_revocation_time_utc"].replace("Z", "+00:00")
            )
            crl_label = f"失効 {jst(crl_time)}"
        ocsp_info = probe.get("ocsp") or {}
        ocsp_label = ocsp_info.get("certificate_status") or "—"
        ocsp_rev_time = ocsp_info.get("revocation_time_utc")
        if ocsp_rev_time:
            ocsp_time = jst(datetime.fromisoformat(ocsp_rev_time.replace("Z", "+00:00")))
        else:
            ocsp_time = "—"
        if ocsp_info.get("signature_valid") is True:
            sig_label = "OK"
            if ocsp_info.get("signer_authorized") is False:
                sig_label = "OK（応答者未認可）"
        elif ocsp_info.get("signature_valid") is False:
            sig_label = "NG"
        else:
            sig_label = "—"
        not_before = datetime.fromisoformat(
            probe["not_before_utc"].replace("Z", "+00:00")
        )
        probe_rows.append(
            [
                f"`{probe['host']}`",
                probe["ca_cn"],
                f"`{probe['serial_hex']}`",
                jst(not_before),
                crl_label,
                ocsp_label,
                ocsp_time,
                sig_label,
            ]
        )
    lines.append(
        markdown_table(
            [
                "ホスト",
                "発行CA",
                "シリアル",
                "notBefore(JST)",
                "CRL",
                "OCSP",
                "OCSP失効時刻(JST)",
                "OCSP署名",
            ],
            probe_rows,
        )
    )

    lines.extend(["", "## 前回スナップショットとの差分", ""])
    if baseline:
        lines.append(
            "初回スナップショットのため、前回との差分はない。次回以降、CRLに新たに追加されたシリアルを集計する。"
        )
    else:
        changed = [
            item
            for item in crls
            if "previous_snapshot" in item
            and not item["previous_snapshot"]["baseline"]
            and (
                item["previous_snapshot"]["new_serials"]
                or item["previous_snapshot"]["removed_serials"]
            )
        ]
        if not changed:
            lines.append("前回から増減したシリアルはない。")
        else:
            diff_rows = []
            for item in changed:
                previous = item["previous_snapshot"]
                diff_rows.append(
                    [
                        item["brand"],
                        item["cn"],
                        f"+{previous['new_serials']:,}",
                        f"-{previous['removed_serials']:,}",
                    ]
                )
            lines.append(
                markdown_table(["ブランド", "中間CA", "追加", "削除"], diff_rows)
            )

    lines.extend(["", "## メモ", ""])
    signature_ok = sum(
        1 for item in crls if item.get("crl", {}).get("signature_valid") is True
    )
    signature_checked = sum(1 for item in crls if "crl" in item)
    lines.append(
        f"- CRL署名検証: {signature_ok}/{signature_checked} 件で有効。"
    )
    ocsp_checked = [
        probe
        for probe in probes
        if probe.get("ocsp") and probe["ocsp"].get("certificate_status")
    ]
    ocsp_sig_ok = sum(
        1 for probe in ocsp_checked if probe["ocsp"].get("signature_valid") is True
    )
    lines.append(
        f"- OCSP応答の署名検証: {ocsp_sig_ok}/{len(ocsp_checked)} 件で有効。"
    )
    revoked_today = [
        item for item in crls if item.get("crl", {}).get("revoked_today_jst_count", 0)
    ]
    lines.append(
        f"- 観測日に失効が記録された中間CA: {len(revoked_today)}/{len(crls)} 件。"
    )
    lines.append(
        "- CRLの日時は失効処理時刻（JSTに換算）。CRLのthisUpdate/nextUpdateとは別。"
    )
    lines.append(
        "- 失効総数・11/5以降の件数には、本件インシデント以外の失効も含まれる。"
    )
    lines.append(
        "- OCSPの`good`はスナップショット時点の状態で、将来も失効しないことを意味しない。"
    )
    lines.append(
        "- CRLはCDN経由のため、`Last-Modified`・`Age`・`thisUpdate`を確認する必要がある。"
    )
    lines.append("")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-probes", action="store_true", help="probe証明書を処理しない")
    parser.add_argument(
        "--refresh-probes",
        action="store_true",
        help="保存済みのプローブ証明書を無視して現在のTLS証明書を取得し直す",
    )
    parser.add_argument("--timeout", type=int, default=120, help="HTTP timeout seconds")
    args = parser.parse_args()

    cas = json.loads(CAS_PATH.read_text(encoding="utf-8"))
    probes_spec = json.loads(PROBES_PATH.read_text(encoding="utf-8"))
    ca_by_slug = {item["slug"]: item for item in cas}
    if len(ca_by_slug) != len(cas):
        raise SystemExit("duplicate CA slug in cas.json")

    observed_at = datetime.now(timezone.utc)
    snapshot_id = observed_at.strftime("%Y%m%dT%H%M%SZ")
    snapshot_dir = SNAPSHOTS_DIR / snapshot_id
    suffix = 2
    while snapshot_dir.exists():
        snapshot_dir = SNAPSHOTS_DIR / f"{snapshot_id}-{suffix}"
        suffix += 1
    snapshot_id = snapshot_dir.name
    (snapshot_dir / "crls").mkdir(parents=True, exist_ok=False)
    (snapshot_dir / "issuers").mkdir()
    (snapshot_dir / "new-revocations").mkdir()
    (snapshot_dir / "ocsp").mkdir()

    previous = find_previous_snapshot(snapshot_id)
    session = requests.Session()
    session.headers.update({"User-Agent": USER_AGENT})

    crls: list[dict[str, Any]] = []
    ca_runtime: dict[str, tuple[dict[str, Any], x509.Certificate | None, x509.Certificate | None, dict[int, x509.RevokedCertificate]]] = {}
    for ca in cas:
        print(f"CRL {ca['slug']} ...", flush=True)
        result, crl, issuer, revoked = collect_crl(
            session, ca, snapshot_dir, previous, observed_at, args.timeout
        )
        crls.append(result)
        ca_runtime[ca["slug"]] = (ca, crl, issuer, revoked)
        if result.get("error"):
            print(f"  ERROR: {result['error']}", flush=True)

    probes: list[dict[str, Any]] = []
    ocsp_history: list[dict[str, Any]] = []
    if not args.no_probes:
        for spec in probes_spec:
            slug = spec["ca"]
            if slug not in ca_by_slug:
                raise SystemExit(f"unknown CA slug in probes.json: {slug}")
            ca, _crl, issuer, revoked = ca_runtime[slug]
            if issuer is None:
                probes.append(
                    {
                        "host": spec["host"],
                        "ca_slug": slug,
                        "ca_cn": ca["cn"],
                        "state": "skipped",
                        "reason": "issuer certificate unavailable",
                    }
                )
                continue
            print(f"probe {spec['host']} ...", flush=True)
            probe, history_row = collect_probe(
                session,
                spec,
                ca,
                issuer,
                revoked,
                snapshot_dir,
                observed_at,
                args.timeout,
                args.refresh_probes,
            )
            probes.append(probe)
            if history_row:
                ocsp_history.append(history_row)
            if probe["state"] != "observed":
                print(f"  skip: {probe['reason']}", flush=True)

    manifest = {
        "snapshot_id": snapshot_id,
        "observed_at_utc": iso(observed_at),
        "observed_at_jst": jst(observed_at),
        "previous_snapshot": previous.name if previous else None,
        "baseline": previous is None,
        "source": {
            "cas": str(CAS_PATH.relative_to(ROOT)),
            "probes": str(PROBES_PATH.relative_to(ROOT)),
        },
        "crls": crls,
        "probes": probes,
    }
    (snapshot_dir / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    history_rows = []
    for item in crls:
        if "crl" not in item:
            continue
        history_rows.append(
            {
                "snapshot_id": snapshot_id,
                "observed_at_utc": iso(observed_at),
                "brand": item["brand"],
                "ca_slug": item["slug"],
                "ca_cn": item["cn"],
                "crl_this_update_utc": item["crl"]["this_update_utc"],
                "crl_next_update_utc": item["crl"]["next_update_utc"],
                "revoked_count": item["crl"]["revoked_count"],
                "revoked_since_cutoff": item["crl"]["revoked_since_cutoff"],
                "revoked_today_jst": item["crl"]["revoked_today_jst_count"],
                "new_serials": item["previous_snapshot"]["new_serials"],
                "removed_serials": item["previous_snapshot"]["removed_serials"],
                "crl_sha256": item["crl"]["sha256"],
            }
        )
    append_csv(
        HISTORY_DIR / "crl-history.csv", CRL_HISTORY_FIELDS, history_rows
    )
    append_csv(
        HISTORY_DIR / "ocsp-history.csv", OCSP_HISTORY_FIELDS, ocsp_history
    )

    summary = build_summary(
        snapshot_id, observed_at, previous is None, crls, probes
    )
    (snapshot_dir / "summary.md").write_text(summary, encoding="utf-8")

    errors = [item for item in crls if item.get("error")]
    print(f"snapshot: {snapshot_dir}")
    print(f"CRLs: {len(crls) - len(errors)}/{len(crls)} ok, probes: {len(probes)}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
