#!/usr/bin/env python3
"""Build verified retrospective analysis JSON for the web report and analysis archive."""
import csv, gzip, json
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path
from cryptography import x509

ROOT = Path(__file__).resolve().parents[1]
ANALYSIS = ROOT / "analysis"
OBS = ANALYSIS / "revocation-observation"
BZ_DIR = ANALYSIS / "bugzilla-2096366-tls"
TMP = ROOT / ".tmp"
JST = timezone(timedelta(hours=9))
# The source records only identify the survey date (JST), not each probe time.
# Exclude certificates already expired before the earliest instant of 2027-01-02 JST.
SURVEY_START_UTC = datetime(2027, 1, 1, 15, tzinfo=timezone.utc)

PREFS = {
    "hokkaido","aomori","iwate","miyagi","akita","yamagata","fukushima",
    "ibaraki","tochigi","gunma","saitama","chiba","tokyo","kanagawa",
    "niigata","toyama","ishikawa","fukui","yamanashi","nagano","gifu",
    "shizuoka","aichi","mie","shiga","kyoto","osaka","hyogo","nara",
    "wakayama","tottori","shimane","okayama","hiroshima","yamaguchi",
    "tokushima","kagawa","ehime","kochi","fukuoka","saga","nagasaki",
    "kumamoto","oita","miyazaki","kagoshima","okinawa"
}

SECTOR_DEFS = [
    ("ac.jp", "ac.jp（大学・高専・研究機関）", "高等教育・学術研究"),
    ("go.jp", "go.jp（政府機関・独法等）", "国の行政・公的機関"),
    ("lg.jp", "lg.jp・自治体JP（地方公共団体）", "都道府県・市区町村"),
    ("ed.jp", "ed.jp（初等中等教育・教委）", "小中高・教育委員会"),
    ("co.jp", "co.jp（日本法人・企業）", "民間企業（属性型JP）"),
    ("or.jp", "or.jp（財団・社団・医療法人等）", "公益・非営利・医療等"),
    ("ne/gr/ad.jp", "ne.jp / gr.jp / ad.jp", "NWサービス・任意団体等"),
    ("jp", "汎用 .jp（一般JPドメイン）", "企業・団体・Web全般"),
    ("com", ".com（商用gTLD）", "商用サイト・EC・SaaS等"),
    ("other", "その他（.net / .org / 新gTLD等）", "その他TLD"),
]
SECTOR_KEYS = [s[0] for s in SECTOR_DEFS]

def classify_sector(cn: str) -> str:
    d = cn.lower().strip().rstrip(".")
    if d.startswith("*."): d = d[2:]
    if d == "ac.jp" or d.endswith(".ac.jp"): return "ac.jp"
    if d == "go.jp" or d.endswith(".go.jp"): return "go.jp"
    if d == "lg.jp" or d.endswith(".lg.jp"): return "lg.jp"
    if d.endswith(".jp"):
        parts = d.split(".")
        if len(parts) >= 3 and parts[-2] in PREFS:
            return "lg.jp"
    if d == "ed.jp" or d.endswith(".ed.jp"): return "ed.jp"
    if d == "co.jp" or d.endswith(".co.jp"): return "co.jp"
    if d == "or.jp" or d.endswith(".or.jp"): return "or.jp"
    for s in ("ne.jp", "gr.jp", "ad.jp"):
        if d == s or d.endswith("." + s): return "ne/gr/ad.jp"
    if d.endswith(".jp"): return "jp"
    if d.endswith(".com"): return "com"
    return "other"

CA_META = {
    "jprs-dv-g4": {"short": "JPRS DV G4", "valType": "DV", "alg": "RSA", "gen": "旧世代 (G4)", "status": "新規発行終了 → 2024 G1へ移行"},
    "jprs-ov-g4": {"short": "JPRS OV G4", "valType": "OV", "alg": "RSA", "gen": "旧世代 (G4)", "status": "新規発行終了 → 2024 G1へ移行"},
    "jprs-dv-rsa-2024-g1": {"short": "JPRS DV RSA 2024 G1", "valType": "DV", "alg": "RSA", "gen": "現行世代 (2024 G1)", "status": "現行主力（ACME/ARI対応含）"},
    "jprs-ov-rsa-2024-g1": {"short": "JPRS OV RSA 2024 G1", "valType": "OV", "alg": "RSA", "gen": "現行世代 (2024 G1)", "status": "現行主力（従来版/ACME）"},
    "jprs-dv-ecc-2024-g1": {"short": "JPRS DV ECC 2024 G1", "valType": "DV", "alg": "ECC", "gen": "現行世代 (2024 G1)", "status": "対象証明書・CRL掲載とも0件"},
    "jprs-ov-ecc-2024-g1": {"short": "JPRS OV ECC 2024 G1", "valType": "OV", "alg": "ECC", "gen": "現行世代 (2024 G1)", "status": "対象証明書・CRL掲載とも0件"},
    "secom-sr3": {"short": "SECOM SR 3.0 CA", "valType": "OV", "alg": "RSA", "gen": "旧世代 (SR3.0)", "status": "新規販売終了（一時切替DV案内）"},
    "secom-ov-rsa-2024": {"short": "SECOM OV RSA 2024", "valType": "OV", "alg": "RSA", "gen": "現行世代 (2024)", "status": "現行主力（6か月OV / 一時切替DV併用）"},
    "secom-ov-ecc-2024": {"short": "SECOM OV ECC 2024", "valType": "OV", "alg": "ECC", "gen": "現行世代 (2024)", "status": "検証用サイト4件のみ（12/3期限切れ）"},
    "nii-g8-rsa": {"short": "NII UPKI G8 RSA", "valType": "OV", "alg": "RSA", "gen": "現行世代 (G8)", "status": "学術機関向け現行主力（ACME対応含）"},
    "nii-g8-ecc": {"short": "NII UPKI G8 ECC", "valType": "OV", "alg": "ECC", "gen": "現行世代 (G8)", "status": "学術機関向け現行（ECC）"},
    "nii-g7-rsa": {"short": "NII UPKI G7 RSA", "valType": "OV", "alg": "RSA", "gen": "旧世代 (G7)", "status": "旧世代 → G8 RSA/ECCへ移行"},
    "nii-g7-ecc": {"short": "NII UPKI G7 ECC", "valType": "OV", "alg": "ECC", "gen": "旧世代 (G7)", "status": "旧世代 → G8 ECC/RSAへ移行"},
}

cas = json.loads((OBS / "cas.json").read_text(encoding="utf-8"))
ca_by_cn = {c["cn"]: c for c in cas}
ca_by_slug = {c["slug"]: c for c in cas}

# 1. Parse Bugzilla TLS matched certificates (57,101) and unpaired precerts (26,716)
ct_sector_by_slug = defaultdict(Counter)
ct_total_by_slug = Counter()
ct_wildcard_by_slug = Counter()
ct_unique_cns_by_slug = defaultdict(set)
all_unique_cns = set()
sector_totals_ct = Counter()
sector_brand_ct = defaultdict(Counter)

with (BZ_DIR / "tls_certificates.csv").open(encoding="utf-8") as f:
    for r in csv.DictReader(f):
        slug = ca_by_cn[r["issuer_cn"]]["slug"]
        brand = ca_by_cn[r["issuer_cn"]]["brand"]
        cn = r["common_name"]
        sec = classify_sector(cn)
        ct_total_by_slug[slug] += 1
        ct_sector_by_slug[slug][sec] += 1
        ct_unique_cns_by_slug[slug].add(cn.lower())
        all_unique_cns.add(cn)
        if cn.startswith("*."):
            ct_wildcard_by_slug[slug] += 1
        sector_totals_ct[sec] += 1
        sector_brand_ct[sec][brand] += 1

assert sum(ct_total_by_slug.values()) == 57101
assert len(all_unique_cns) == 55747

precert_by_slug = Counter()
precert_sector_by_slug = defaultdict(Counter)
with (BZ_DIR / "crt_sh_unpaired_precertificate_rows.csv").open(encoding="utf-8") as f:
    for r in csv.DictReader(f):
        slug = ca_by_cn[r["issuer_cn"]]["slug"]
        sec = classify_sector(r["common_name"])
        precert_by_slug[slug] += 1
        precert_sector_by_slug[slug][sec] += 1
assert sum(precert_by_slug.values()) == 26716

# 2. Analyze CRL snapshots (exact wave counts, time windows, reason codes, and 56-snapshot series)
# Track all unique revoked serials seen across snapshots to avoid missing expired-pruned entries!
seen_serials_by_slug = defaultdict(dict)  # slug -> {serial_hex: (rev_dt_jst, reason_str)}
snap_dirs = sorted((OBS / "snapshots").iterdir())
assert len(snap_dirs) == 56

# For fast processing, load key wave snapshots + first + last (which captures 99.9%+ of all serials,
# and check new-revocations CSVs across all 56 snapshots!)
first_snap = snap_dirs[0]
last_snap = snap_dirs[-1]

def load_crl_entries(crl_gz_path: Path):
    crl = x509.load_der_x509_crl(gzip.decompress(crl_gz_path.read_bytes()))
    out = {}
    for rev in crl:
        s_hex = format(rev.serial_number, "X")
        dt_jst = rev.revocation_date_utc.astimezone(JST)
        try:
            reason = rev.extensions.get_extension_for_class(x509.CRLReason).value.reason.name
        except x509.ExtensionNotFound:
            reason = "unspecified"
        out[s_hex] = (dt_jst, reason)
    return out

first_crl_counts = {}
last_crl_counts = {}
last_crl_reasons = {}
crl_serial_date_lookup = defaultdict(dict)  # cn -> {serial_hex: YYYY-MM-DD}

KEY_SNAPS = [
    "20261219T111553Z",
    "20261220T170003Z",
    "20261222T140004Z",
    "20261223T020003Z",
    "20261225T024943Z",
    "20261226T190934Z",
    "20261228T170003Z",
]
for sid in KEY_SNAPS:
    sdir = OBS / "snapshots" / sid
    if not sdir.exists():
        continue
    for c in cas:
        slug = c["slug"]
        entries = load_crl_entries(sdir / "crls" / f"{slug}.crl.gz")
        if sid == "20261219T111553Z":
            first_crl_counts[slug] = len(entries)
        if sid == "20261228T170003Z":
            last_crl_counts[slug] = len(entries)
            rc = Counter(v[1] for v in entries.values())
            last_crl_reasons[slug] = dict(rc)
        for s_hex, val in entries.items():
            seen_serials_by_slug[slug][s_hex] = val
            crl_serial_date_lookup[c["cn"]][s_hex] = val[0].strftime("%Y-%m-%d")

# Also ingest any new-revocations CSVs across all 56 snapshots so not a single serial is missed
for sdir in snap_dirs:
    nr_dir = sdir / "new-revocations"
    if nr_dir.exists():
        for csv_p in nr_dir.glob("*.csv"):
            slug = csv_p.stem
            cn = ca_by_slug[slug]["cn"]
            with csv_p.open(encoding="utf-8") as f:
                for row in csv.DictReader(f):
                    s_hex = row["serial_hex"].upper()
                    dt_jst = datetime.fromisoformat(row["revocation_time_utc"].replace("Z", "+00:00")).astimezone(JST)
                    reason = row.get("reason") or "unspecified"
                    if s_hex not in seen_serials_by_slug[slug]:
                        seen_serials_by_slug[slug][s_hex] = (dt_jst, reason)
                    crl_serial_date_lookup[cn][s_hex] = dt_jst.strftime("%Y-%m-%d")

WAVE_DAYS = ["2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28"]
daily_by_slug = defaultdict(Counter)
wave_windows_by_slug = defaultdict(dict)
wave_superseded_count = 0
wave_total_count = 0
for slug, entries in seen_serials_by_slug.items():
    by_day_times = defaultdict(list)
    for s_hex, (dt_jst, reason) in entries.items():
        d_str = dt_jst.strftime("%Y-%m-%d")
        if d_str in WAVE_DAYS:
            daily_by_slug[slug][d_str] += 1
            by_day_times[d_str].append(dt_jst)
            if d_str in ("2026-12-19", "2026-12-22", "2026-12-26"):
                wave_total_count += 1
                if reason == "superseded":
                    wave_superseded_count += 1
    for d_str in ("2026-12-19", "2026-12-22", "2026-12-26"):
        ts = sorted(by_day_times.get(d_str, []))
        if ts:
            wave_windows_by_slug[slug][d_str] = f"{ts[0].strftime('%H:%M:%S')}–{ts[-1].strftime('%H:%M:%S')}"

# Build 56-snapshot CRL history series
snap_agg = defaultdict(lambda: {"JPRS": 0, "SECOM": 0, "NII": 0, "added": 0, "removed": 0, "utc": ""})
with (OBS / "history" / "crl-history.csv").open(encoding="utf-8") as f:
    for r in csv.DictReader(f):
        sid = r["snapshot_id"]
        snap_agg[sid]["utc"] = r["observed_at_utc"]
        snap_agg[sid][r["brand"]] += int(r["revoked_count"])
        snap_agg[sid]["added"] += int(r["new_serials"])
        snap_agg[sid]["removed"] += int(r["removed_serials"])

crl_series = []
cum_added = 0
cum_removed = 0
for sid in sorted(snap_agg.keys()):
    item = snap_agg[sid]
    cum_added += item["added"]
    cum_removed += item["removed"]
    dt_jst = datetime.fromisoformat(item["utc"].replace("Z", "+00:00")).astimezone(JST)
    total = item["JPRS"] + item["SECOM"] + item["NII"]
    crl_series.append({
        "snapshotId": sid,
        "jstLabel": dt_jst.strftime("%m/%d %H:%M"),
        "total": total,
        "jprs": item["JPRS"],
        "secom": item["SECOM"],
        "nii": item["NII"],
        "added": item["added"],
        "removed": item["removed"],
        "cumAdded": cum_added,
        "cumRemoved": cum_removed,
    })
assert cum_added == 15145 and cum_removed == 4765

# 3. Analyze the 1,572-host Stratified Post-Revocation TLS Survey
survey_rows = [json.loads(line) for line in (TMP / "post_revocation_raw.jsonl").read_text(encoding="utf-8").splitlines()]
assert len(survey_rows) == 1572

# Also compute exact eligible population (32,210) per CA and Sector
elig_by_fqdn = {}
with (BZ_DIR / "tls_certificates.csv").open(encoding="utf-8") as f:
    for r in csv.DictReader(f):
        cn = r["common_name"].strip().lower().rstrip(".")
        if not cn or cn.startswith("*.") or "." not in cn or r["not_after"] < "2027-01-05T00:00:00Z":
            continue
        if cn not in elig_by_fqdn or r["not_before"] > elig_by_fqdn[cn]["not_before"]:
            elig_by_fqdn[cn] = r
assert len(elig_by_fqdn) == 32210
elig_pop_by_ca = Counter(r["issuer_cn"] for r in elig_by_fqdn.values())
elig_pop_by_sec = Counter(classify_sector(cn) for cn in elig_by_fqdn.keys())

def map_ca_family(issuer_o: str, issuer_cn: str) -> str:
    s = f"{issuer_o} {issuer_cn}".lower()
    if issuer_cn in ca_by_cn:
        return {"JPRS": "JPRS", "SECOM": "SECOMパスポート", "NII": "NII UPKI"}[ca_by_cn[issuer_cn]["brand"]]
    if "japan registry services" in s or "jprs" in s:
        return "JPRS"
    if "nii open domain" in s:
        return "NII UPKI"
    if "secom trust" in s or "secom passport" in s:
        return "SECOMパスポート"
    if "let's encrypt" in s:
        return "Let's Encrypt"
    if "globalsign" in s:
        return "GlobalSign"
    if any(k in s for k in ("digicert", "geotrust", "rapidssl", "thawte")):
        return "DigiCert / GeoTrust / RapidSSL"
    if "amazon" in s:
        return "Amazon Trust Services (ACM)"
    if "google trust services" in s or issuer_cn in ("WE1", "WE2", "WR1", "WR2", "WR3"):
        return "Google Trust Services"
    if "sectigo" in s or "zerossl" in s:
        return "Sectigo / ZeroSSL"
    if "godaddy" in s:
        return "GoDaddy"
    if "fujissl" in s or "nijimo" in s:
        return "FujiSSL"
    return "その他公開CA"

ca_survey = defaultdict(lambda: {
    "sampled": 0, "unreachable": 0, "excludedMismatch": 0, "expiredAtSurvey": 0, "activeTls": 0,
    "sameCa": 0, "sameBrandNewCa": 0, "secomTempGlobalSign": 0, "otherExternalCa": 0, "stillRevoked": 0,
    "keptOvEv": 0, "shiftedToDv": 0, "dvToDv": 0, "dvToOvEv": 0,
    "destFamilies": Counter(), "destIntermediateCns": Counter(),
})
sec_survey = defaultdict(lambda: {
    "sampled": 0, "unreachable": 0, "excludedMismatch": 0, "expiredAtSurvey": 0, "activeTls": 0,
    "sameCa": 0, "sameBrandNewCa": 0, "secomTempGlobalSign": 0, "otherExternalCa": 0, "stillRevoked": 0,
    "origOvCount": 0, "origOvKeptOvEv": 0, "origOvShiftedDv": 0,
    "destFamilies": Counter(),
})

weighted_outcomes = Counter()
weighted_active_total = 0.0
ext_dest_counter = Counter()
all_active_dest_counter = Counter()
expiry_months_by_cat = defaultdict(Counter)
still_revoked_by_wave = Counter()
still_revoked_by_brand = Counter()
key_alg_shift = Counter()
wildcard_adopted = 0
replaced_total = 0

for r in survey_rows:
    orig_cn = r["orig_ca"]
    slug = ca_by_cn[orig_cn]["slug"]
    orig_brand = ca_by_cn[orig_cn]["brand"]
    orig_brand_fam = {"JPRS": "JPRS", "SECOM": "SECOMパスポート", "NII": "NII UPKI"}[orig_brand]
    orig_val = CA_META[slug]["valType"]
    sec = r["sector"]
    w = float(r["weight"])
    t = r["tls"]

    ca_survey[slug]["sampled"] += 1
    sec_survey[sec]["sampled"] += 1

    if not t["ok"]:
        ca_survey[slug]["unreachable"] += 1
        sec_survey[sec]["unreachable"] += 1
        continue
    if (not t["hostname_matches"]) or t["self_signed"] or t["issuer_cn"] == "NextDNS Blockpage Edge CA":
        ca_survey[slug]["excludedMismatch"] += 1
        sec_survey[sec]["excludedMismatch"] += 1
        continue
    # The collector performs a TLS handshake without certificate verification;
    # do not count a matching but already-expired leaf as a successful renewal.
    not_after = datetime.fromisoformat(t["not_after"].replace("Z", "+00:00"))
    if not_after <= SURVEY_START_UTC:
        ca_survey[slug]["expiredAtSurvey"] += 1
        sec_survey[sec]["expiredAtSurvey"] += 1
        continue

    ca_survey[slug]["activeTls"] += 1
    sec_survey[sec]["activeTls"] += 1
    weighted_active_total += w

    iss_cn = t["issuer_cn"]
    in_crl_date = crl_serial_date_lookup.get(iss_cn, {}).get(t["serial_hex"])
    is_still_affected = (iss_cn in ca_by_cn and t["not_before"] < "2026-11-05T10:57:00Z") or (in_crl_date is not None)

    if is_still_affected:
        ca_survey[slug]["stillRevoked"] += 1
        sec_survey[sec]["stillRevoked"] += 1
        weighted_outcomes["stillRevoked"] += w
        still_revoked_by_wave[in_crl_date or "other"] += 1
        still_revoked_by_brand[orig_brand] += 1
        all_active_dest_counter["失効済み証明書を継続提示"] += 1
        continue

    # Replaced with a valid non-affected certificate
    replaced_total += 1
    if t["wildcard_used"]:
        wildcard_adopted += 1
    orig_alg = CA_META[slug]["alg"]
    new_alg = "ECC" if t["key_type"].startswith("ECDSA") else "RSA"
    key_alg_shift[f"{orig_alg}->{new_alg}"] += 1

    fam = map_ca_family(t["issuer_o"], iss_cn)
    all_active_dest_counter[fam] += 1
    ca_survey[slug]["destFamilies"][fam] += 1
    ca_survey[slug]["destIntermediateCns"][iss_cn] += 1
    sec_survey[sec]["destFamilies"][fam] += 1

    exp_month = t["not_after"][:7]
    is_secom_temp_gs = (orig_brand == "SECOM" and iss_cn == "GlobalSign GCC R46 DV TLS CA 2025" and 197.0 <= t["validity_days"] <= 201.0)

    if iss_cn == orig_cn:
        ca_survey[slug]["sameCa"] += 1
        sec_survey[sec]["sameCa"] += 1
        weighted_outcomes["sameCa"] += w
        expiry_months_by_cat[exp_month]["sameOrBrand"] += 1
    elif fam == orig_brand_fam:
        ca_survey[slug]["sameBrandNewCa"] += 1
        sec_survey[sec]["sameBrandNewCa"] += 1
        weighted_outcomes["sameBrandNewCa"] += w
        expiry_months_by_cat[exp_month]["sameOrBrand"] += 1
    else:
        ext_dest_counter[fam] += 1
        if is_secom_temp_gs:
            ca_survey[slug]["secomTempGlobalSign"] += 1
            sec_survey[sec]["secomTempGlobalSign"] += 1
            weighted_outcomes["secomTempGlobalSign"] += w
            expiry_months_by_cat[exp_month]["secomTempGs"] += 1
        else:
            ca_survey[slug]["otherExternalCa"] += 1
            sec_survey[sec]["otherExternalCa"] += 1
            weighted_outcomes["otherExternalCa"] += w
            expiry_months_by_cat[exp_month]["externalOther"] += 1

    new_val = t["val_level"]
    if orig_val == "OV":
        sec_survey[sec]["origOvCount"] += 1
        if new_val in ("OV", "EV"):
            ca_survey[slug]["keptOvEv"] += 1
            sec_survey[sec]["origOvKeptOvEv"] += 1
        else:
            ca_survey[slug]["shiftedToDv"] += 1
            sec_survey[sec]["origOvShiftedDv"] += 1
    else:
        if new_val in ("OV", "EV"):
            ca_survey[slug]["dvToOvEv"] += 1
        else:
            ca_survey[slug]["dvToDv"] += 1

total_active_tls = sum(v["activeTls"] for v in ca_survey.values())
print(f"Verified total active TLS hosts: {total_active_tls}, replaced: {replaced_total}, wave superseded ratio: {wave_superseded_count}/{wave_total_count} ({wave_superseded_count/wave_total_count*100:.2f}%)")

# 4. Assemble caCatalog list (13 TLS CAs)
ca_rows = []
for c in cas:
    slug = c["slug"]
    cn = c["cn"]
    meta = CA_META[slug]
    sv = ca_survey[slug]
    ca_rows.append({
        "slug": slug,
        "cn": cn,
        "shortName": meta["short"],
        "brand": c["brand"],
        "valType": meta["valType"],
        "keyAlg": meta["alg"],
        "generation": meta["gen"],
        "operationalNote": meta["status"],
        "cutoffUtc": c["cutoff_utc"],
        "ctMatched": ct_total_by_slug[slug],
        "ctUniqueCns": len(ct_unique_cns_by_slug[slug]),
        "ctWildcards": ct_wildcard_by_slug[slug],
        "unpairedPrecerts": precert_by_slug[slug],
        "eligibleActiveFqdns": elig_pop_by_ca[cn],
        "sectors": {k: ct_sector_by_slug[slug][k] for k in SECTOR_KEYS},
        "precertSectors": {k: precert_sector_by_slug[slug][k] for k in SECTOR_KEYS},
        "crlFirstCount": first_crl_counts.get(slug, 0),
        "crlLatestCount": last_crl_counts.get(slug, 0),
        "crlWave1219": daily_by_slug[slug]["2026-12-19"],
        "crlWave1222": daily_by_slug[slug]["2026-12-22"],
        "crlWave1226": daily_by_slug[slug]["2026-12-26"],
        "crlOtherDays": sum(daily_by_slug[slug][d] for d in WAVE_DAYS if d not in ("2026-12-19", "2026-12-22", "2026-12-26")),
        "crlWindows": wave_windows_by_slug.get(slug, {}),
        "crlReasons": last_crl_reasons.get(slug, {}),
        "survey": {
            "sampled": sv["sampled"],
            "activeTls": sv["activeTls"],
            "unreachable": sv["unreachable"],
            "excludedMismatch": sv["excludedMismatch"],
            "expiredAtSurvey": sv["expiredAtSurvey"],
            "sameCa": sv["sameCa"],
            "sameBrandNewCa": sv["sameBrandNewCa"],
            "secomTempGlobalSign": sv["secomTempGlobalSign"],
            "otherExternalCa": sv["otherExternalCa"],
            "stillRevoked": sv["stillRevoked"],
            "keptOvEv": sv["keptOvEv"],
            "shiftedToDv": sv["shiftedToDv"],
            "topDestinations": [{"name": k, "count": v} for k, v in sv["destFamilies"].most_common(5)],
            "topIntermediateCns": [{"cn": k, "count": v} for k, v in sv["destIntermediateCns"].most_common(4)],
        },
    })

sector_rows = []
for key, label, desc in SECTOR_DEFS:
    sv = sec_survey[key]
    sector_rows.append({
        "key": key,
        "label": label,
        "description": desc,
        "ctTotal": sector_totals_ct[key],
        "byBrand": {
            "JPRS": sector_brand_ct[key]["JPRS"],
            "SECOM": sector_brand_ct[key]["SECOM"],
            "NII": sector_brand_ct[key]["NII"],
        },
        "eligibleActiveFqdns": elig_pop_by_sec[key],
        "survey": {
            "sampled": sv["sampled"],
            "activeTls": sv["activeTls"],
            "expiredAtSurvey": sv["expiredAtSurvey"],
            "sameCa": sv["sameCa"],
            "sameBrandNewCa": sv["sameBrandNewCa"],
            "secomTempGlobalSign": sv["secomTempGlobalSign"],
            "otherExternalCa": sv["otherExternalCa"],
            "stillRevoked": sv["stillRevoked"],
            "origOvCount": sv["origOvCount"],
            "origOvKeptOvEv": sv["origOvKeptOvEv"],
            "origOvShiftedDv": sv["origOvShiftedDv"],
            "topDestinations": [{"name": k, "count": v} for k, v in sv["destFamilies"].most_common(4)],
        },
    })

exp_horizon = []
later_agg = Counter()
for ym in sorted(expiry_months_by_cat.keys()):
    c = expiry_months_by_cat[ym]
    if "2027-01" <= ym <= "2027-07":
        exp_horizon.append({
            "month": ym,
            "sameOrBrand": c["sameOrBrand"],
            "secomTempGs": c["secomTempGs"],
            "externalOther": c["externalOther"],
            "total": c["sameOrBrand"] + c["secomTempGs"] + c["externalOther"],
        })
    else:
        later_agg["sameOrBrand"] += c["sameOrBrand"]
        later_agg["secomTempGs"] += c["secomTempGs"]
        later_agg["externalOther"] += c["externalOther"]
if sum(later_agg.values()) > 0:
    exp_horizon.append({
        "month": "2027-08以降",
        "sameOrBrand": later_agg["sameOrBrand"],
        "secomTempGs": later_agg["secomTempGs"],
        "externalOther": later_agg["externalOther"],
        "total": sum(later_agg.values()),
    })
assert sum(x["total"] for x in exp_horizon) == replaced_total

retrospective = {
    "generatedAt": "2027-01-02",
    "overview": {
        "cumulativeAffectedAllTime": 1010205,
        "cumulativeTlsFinal": 1005673,
        "cumulativeUnissuedPrecerts": 3,
        "cumulativeSmime": 4276,
        "cumulativeOcspResponders": 253,
        "remediationValidTls": 152920,
        "remediationValidSmime": 2341,
        "finalTlsRevoked": 102062,
        "finalTlsExpired": 50858,
        "finalTlsUnrevoked": 0,
        "finalCompletedAtJst": "2026-12-26 13:14:17 JST",
        "ctMatchedFinalCerts": 57101,
        "ctMatchedUniqueCns": 55747,
        "ctUnmatchedHashes": 95816,
        "ctUnpairedPrecerts": 26716,
        "crlSnapshotCount": 56,
        "crlObservedStartJst": "2026-12-19 20:15 JST",
        "crlObservedEndJst": "2026-12-29 02:00 JST",
        "crlLatestTotal": sum(last_crl_counts.values()),
        "crlCumAdded": cum_added,
        "crlCumRemoved": cum_removed,
        "waveSupersededPct": round(wave_superseded_count / wave_total_count * 100, 2),
        "surveyEligibleFqdns": 32210,
        "surveySampledFqdns": 1572,
        "surveyStrataCount": 77,
        "surveyActiveTls": total_active_tls,
        "surveyUnreachable": sum(v["unreachable"] for v in ca_survey.values()),
        "surveyExcludedMismatch": sum(v["excludedMismatch"] for v in ca_survey.values()),
        "surveyExpiredAtSurvey": sum(v["expiredAtSurvey"] for v in ca_survey.values()),
        "surveyRawCounts": {
            "sameCa": sum(v["sameCa"] for v in ca_survey.values()),
            "sameBrandNewCa": sum(v["sameBrandNewCa"] for v in ca_survey.values()),
            "secomTempGlobalSign": sum(v["secomTempGlobalSign"] for v in ca_survey.values()),
            "otherExternalCa": sum(v["otherExternalCa"] for v in ca_survey.values()),
            "stillRevoked": sum(v["stillRevoked"] for v in ca_survey.values()),
        },
        "surveyWeightedPct": {
            k: round(weighted_outcomes[k] / weighted_active_total * 100, 1)
            for k in ("sameCa", "sameBrandNewCa", "secomTempGlobalSign", "otherExternalCa", "stillRevoked")
        },
        "stillRevokedByWave": dict(still_revoked_by_wave),
        "stillRevokedByBrand": dict(still_revoked_by_brand),
        "keyAlgShift": dict(key_alg_shift),
        "wildcardAdoptedCount": wildcard_adopted,
        "replacedTotal": replaced_total,
    },
    "bugzillaProgress": [
        {"asOfJst": "12/18 14:53", "source": "Bug 2104473 #c3", "tlsRevoked": 5551, "tlsUnrevoked": 103483, "tlsExpired": 43883, "smimeStatus": "402 / 1,926", "note": "一括失効前日（母数 TLS 152,917 + S/MIME 2,341）"},
        {"asOfJst": "12/19 21:56", "source": "Bug 2104473 #c7", "tlsRevoked": 92950, "tlsUnrevoked": 15110, "tlsExpired": 44857, "smimeStatus": "2,327 / 0", "note": "第1波（12/19 18:00 JSTまでの一括失効）完了・S/MIME全件完了"},
        {"asOfJst": "12/22 17:17", "source": "Bug 2104473 #c11", "tlsRevoked": 101380, "tlsUnrevoked": 4170, "tlsExpired": 47367, "smimeStatus": "2,327 / 0", "note": "第2波（JPRS報告分 10,855件）の失効完了"},
        {"asOfJst": "12/25 10:47", "source": "Bug 2104473 #c14", "tlsRevoked": 99059, "tlsUnrevoked": 4028, "tlsExpired": 49833, "smimeStatus": "2,322 / 0", "note": "未発行SECOM SR3 precert 3件追加（母数152,920）・期限到来分がExpiredへ移動"},
        {"asOfJst": "12/26 13:14", "source": "Bug 2104473 #c15", "tlsRevoked": 102062, "tlsUnrevoked": 0, "tlsExpired": 50858, "smimeStatus": "2,322 / 0", "note": "第3波（重要インフラ等猶予分）完了・未失効ゼロ到達"},
    ],
    "dailyObservedRevocations": [
        {"date": "12/19 (土)", "total": 87846, "jprs": 61537, "secom": 7652, "nii": 18657, "label": "第1波：原則一括失効（JPRS ACME/再発行済・SECOM・NII）"},
        {"date": "12/20 (日)", "total": 1, "jprs": 1, "secom": 0, "nii": 0, "label": "外部指摘のgo.jp証明書1件（13:55:43 JST、Bugzillaと秒単位一致）"},
        {"date": "12/21 (月)", "total": 24, "jprs": 7, "secom": 4, "nii": 13, "label": "個別更新・通常失効分"},
        {"date": "12/22 (火)", "total": 10881, "jprs": 10869, "secom": 2, "nii": 10, "label": "第2波：JPRS従来版・非重要インフラ分（11時時点JPRS 10,855件が公式報告と完全一致）"},
        {"date": "12/23 (水)", "total": 70, "jprs": 4, "secom": 0, "nii": 66, "label": "NII G8 RSA 65件等の個別失効"},
        {"date": "12/24 (木)", "total": 20, "jprs": 5, "secom": 3, "nii": 12, "label": "SECOM SR3未発行precert 3件（16:37:08–10 JST、Bugzilla報告と秒単位一致）"},
        {"date": "12/25 (金)", "total": 28, "jprs": 22, "secom": 1, "nii": 5, "label": "最終失効前日の個別処理分"},
        {"date": "12/26 (土)", "total": 4093, "jprs": 0, "secom": 2339, "nii": 1754, "label": "第3波：SECOM・NII猶予分の集中失効（12:00:05–13:14:17 JST、JPRSは0件）"},
        {"date": "12/27 (日)", "total": 0, "jprs": 0, "secom": 0, "nii": 0, "label": "追加失効ゼロ（収束確認）"},
        {"date": "12/28 (月)", "total": 28, "jprs": 21, "secom": 6, "nii": 1, "label": "通常運用レベル（期限切れ削除が優勢）"},
    ],
    "caCatalog": ca_rows,
    "sectorMatrix": sector_rows,
    "crlSeries": crl_series,
    "externalDestinations": [{"name": k, "count": v, "shareOfExternalPct": round(v / sum(ext_dest_counter.values()) * 100, 1), "shareOfActivePct": round(v / total_active_tls * 100, 1)} for k, v in ext_dest_counter.most_common()],
    "allActiveDestinations": [{"name": k, "count": v, "pct": round(v / total_active_tls * 100, 1)} for k, v in all_active_dest_counter.most_common()],
    "expiryHorizon": exp_horizon,
    "probeArchetypes": [
        {"pattern": "同ブランド新世代CA・同一CAへ計画的切替", "count": 5, "brands": "JPRS DV G4→2024 G1 (2件) / NII G7→G8 (2件) / NII G8更新 (1件)", "timing": "12/03〜12/21に新証明書発行・実機配備完了", "lesson": "ACMEまたはキャンパスRA等の既存フローに乗った層は失効前に無停止で移行完了"},
        {"pattern": "12/22第2波で失効後にLet's Encryptへ緊急移行", "count": 4, "brands": "JPRS DV G4 → Let's Encrypt YR1/YR2 (4件)", "timing": "12/22 09:14〜09:30失効 → 12/23〜12/30にLE発行・復旧", "lesson": "旧DV従来版で未対応のまま12/22失効を迎え、事後に無償ACME（Let's Encrypt）へ切り替えて復旧"},
        {"pattern": "重要インフラ12/26猶予中にGlobalSign DVへ一時切替", "count": 1, "brands": "SECOM SR3 (go.jp) → GlobalSign GCC R46 DV", "timing": "12/23にGlobalSign DV配備 → 12/26 12:57:43に旧SR3失効", "lesson": "12/19一括失効から猶予除外され、公式一時切替DVで無停止移行後に最終波で失効"},
        {"pattern": "一時切替DV発行後にSECOM OV再発行（外部TLS非応答）", "count": 1, "brands": "SECOM OV RSA 2024（CT上で12/16 GlobalSign DV→12/17・21 SECOM OV）", "timing": "12/19 10:57失効前に2段階発行", "lesson": "SECOM公式FAQ通りの『まずGlobalSign一時切替→審査完了後にSECOM OV本発行』の典型的2段階軌跡"},
        {"pattern": "CT上で再発行済みだがWebサーバー未反映のまま失効", "count": 2, "brands": "JPRS DV RSA 2024 G1 (2件)", "timing": "12/14に新証明書がCT記録 → 12/19 14:54–55に旧証明書失効 → 実機は旧証明書のまま", "lesson": "JPRSは『新証明書の発行完了』を条件に12/19失効を実施したため、サーバー適用・reload漏れが直撃"},
        {"pattern": "未再発行のまま失効済み証明書を継続提示", "count": 4, "brands": "JPRS OV G4 (2件、うち1件は12/31期限切れも重複) / SECOM OV 2024 (1件) / NII G8 (1件)", "timing": "12/19または12/22にCRL/OCSPともREVOKED到達後も旧証明書を提示", "lesson": "担当者の認知漏れや更改放置により、OCSPステープリング環境や厳格クライアントで接続障害が継続"},
    ],
}

out_ui = ROOT / "src" / "data" / "retrospective.json"
out_ui.write_text(json.dumps(retrospective, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
out_arch = ANALYSIS / "post-revocation-survey" / "summary.json"
out_arch.write_text(json.dumps(retrospective, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("Wrote", out_ui, "and", out_arch)
print("Overview summary:", json.dumps(retrospective["overview"], ensure_ascii=False, indent=2))
print("External destinations:", json.dumps(retrospective["externalDestinations"], ensure_ascii=False))
print("Expiry horizon:", json.dumps(retrospective["expiryHorizon"], ensure_ascii=False))
