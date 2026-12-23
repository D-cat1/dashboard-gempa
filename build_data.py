import collections
import datetime
import json
import re

WIB = datetime.timezone(datetime.timedelta(hours=7))

SEA_MAP = {
    "Banda Sea": "Laut Banda",
    "Molucca Sea": "Laut Maluku",
    "Flores Sea": "Laut Flores",
    "Arafura Sea": "Laut Arafura",
    "Java Sea": "Laut Jawa",
    "Savu Sea": "Laut Sawu",
    "Celebes Sea": "Laut Sulawesi",
}

EXCLUDE_NO_COMMA = {
    "Palau region",
    "East Timor region",
    "Philippine Islands region",
}

BULAN = {
    1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr", 5: "Mei", 6: "Jun",
    7: "Jul", 8: "Agu", 9: "Sep", 10: "Okt", 11: "Nov", 12: "Des",
}
NAMA_BULAN = {
    1: "Januari", 2: "Februari", 3: "Maret", 4: "April", 5: "Mei", 6: "Juni",
    7: "Juli", 8: "Agustus", 9: "September", 10: "Oktober", 11: "November", 12: "Desember",
}

COMPASS_RE = re.compile(r"^\d+\s+km\s+[NSEW]{1,3}\s+of\s+")

with open("usgs-indonesia.json", encoding="utf-8") as fh:
    src = json.load(fh)

all_feats = [
    f for f in src["features"]
    if (
        ", Indonesia" in (f["properties"]["place"] or "")
        or ("," not in (f["properties"]["place"] or "") and (f["properties"]["place"] or "") not in EXCLUDE_NO_COMMA)
    )
]
print("Setelah filter:", len(all_feats), "dari", len(src["features"]))


def to_dt(ts_ms):
    return datetime.datetime.fromtimestamp(ts_ms / 1000, WIB)


def tanggal_singkat(ts_ms):
    d = to_dt(ts_ms)
    return "%d %s %d" % (d.day, BULAN[d.month], d.year)


def tanggal_indo(ts_ms):
    d = to_dt(ts_ms)
    return "%d %s %d" % (d.day, NAMA_BULAN[d.month], d.year)


def place_short(place):
    if not place:
        return "Tidak diketahui"
    head = place.split(",")[0].strip()
    head = COMPASS_RE.sub("", head).strip()
    return SEA_MAP.get(head, head)


def depth_bucket(depth_km):
    if depth_km < 70:
        return "Dangkal (<70 km)"
    if depth_km <= 300:
        return "Menengah (70–300 km)"
    return "Dalam (>300 km)"


def summarize_group(items):
    if not items:
        return None
    n = len(items)
    strongest = max(items, key=lambda x: x["mag"])
    avg_mag = round(sum(x["mag"] for x in items) / n, 1)
    avg_depth = round(sum(x["depth"] for x in items) / n)
    m5 = sum(1 for x in items if x["mag"] >= 5.0)
    m6 = sum(1 for x in items if x["mag"] >= 6.0)
    felt = sum(1 for x in items if x["felt"])
    tsunami = sum(1 for x in items if x["tsunami"])
    top_loc, top_loc_n = collections.Counter(x["loc"] for x in items).most_common(1)[0]
    return {
        "maxMag": strongest["mag"],
        "maxLoc": strongest["loc"],
        "maxDate": strongest["dateShort"],
        "maxDepth": round(strongest["depth"]),
        "avgMag": avg_mag,
        "avgDepth": avg_depth,
        "m5": m5,
        "m6": m6,
        "felt": felt,
        "tsunami": tsunami,
        "topLoc": top_loc,
        "topLocCount": top_loc_n,
    }


records = []
for f in all_feats:
    pr = f["properties"]
    geo = f["geometry"]["coordinates"]
    dt = to_dt(pr["time"])
    records.append({
        "time": pr["time"],
        "year": dt.year,
        "month": dt.month,
        "dateShort": tanggal_singkat(pr["time"]),
        "dateFull": tanggal_indo(pr["time"]),
        "mag": float(pr["mag"] or 0.0),
        "depth": float(geo[2] if geo[2] is not None else 0.0),
        "loc": place_short(pr["place"]),
        "felt": bool(pr.get("felt")),
        "tsunami": bool(pr.get("tsunami")),
    })

years = sorted({r["year"] for r in records})
all_ym = [(r["year"], r["month"]) for r in records]
first_ym, last_ym = min(all_ym), max(all_ym)

month_keys = []
month_labels = []
month_full_labels = []
cur = datetime.date(first_ym[0], first_ym[1], 1)
end = datetime.date(last_ym[0], last_ym[1], 1)
while cur <= end:
    month_keys.append((cur.year, cur.month))
    month_labels.append("%s %02d" % (BULAN[cur.month], cur.year % 100))
    month_full_labels.append("%s %d" % (NAMA_BULAN[cur.month], cur.year))
    cur = datetime.date(cur.year + (cur.month == 12), (cur.month % 12) + 1, 1)

DEPTH_LABELS = [
    "Dangkal (<70 km)",
    "Menengah (70–300 km)",
    "Dalam (>300 km)",
]


def aggregate(sub, min_mag_label):
    by_month = collections.defaultdict(list)
    by_region = collections.defaultdict(list)
    by_depth = collections.defaultdict(list)
    by_year = collections.defaultdict(list)
    per_year_mag = collections.OrderedDict((y, collections.Counter()) for y in years)

    for r in sub:
        by_month[(r["year"], r["month"])].append(r)
        by_region[r["loc"]].append(r)
        by_depth[depth_bucket(r["depth"])].append(r)
        by_year[r["year"]].append(r)
        band = "4.5-4.9" if r["mag"] < 5.0 else ("5.0-5.9" if r["mag"] < 6.0 else ">=6.0")
        per_year_mag[r["year"]][band] += 1

    strongest = max(sub, key=lambda r: r["mag"])
    month_counts = [len(by_month[k]) for k in month_keys]
    month_details = [summarize_group(by_month[k]) for k in month_keys]

    peak_idx = max(range(len(month_counts)), key=lambda i: month_counts[i])
    peak_month_label = month_full_labels[peak_idx]

    top_regions = sorted(by_region.items(), key=lambda kv: (-len(kv[1]), kv[0]))[:12]
    region_labels = [k for k, _ in top_regions]
    region_values = [len(v) for _, v in top_regions]
    region_details = [summarize_group(v) for _, v in top_regions]

    depth_values = [len(by_depth[lbl]) for lbl in DEPTH_LABELS]
    depth_details = [summarize_group(by_depth[lbl]) for lbl in DEPTH_LABELS]

    year_details = [summarize_group(by_year[y]) for y in years]

    return {
        "label": min_mag_label,
        "kpi": {
            "total": len(sub),
            "terkuatMag": strongest["mag"],
            "terkuatTempat": strongest["loc"],
            "terkuatTanggal": strongest["dateFull"],
            "terkuatKedalaman": round(strongest["depth"]),
            "tsunami": sum(1 for r in sub if r["tsunami"]),
            "dirasakan": sum(1 for r in sub if r["felt"]),
            "rataKedalaman": round(sum(r["depth"] for r in sub) / len(sub)),
            "puncakBulan": peak_month_label,
            "puncakJumlah": month_counts[peak_idx],
        },
        "bulanan": {
            "labels": month_labels,
            "fullLabels": month_full_labels,
            "values": month_counts,
            "details": month_details,
            "puncakBulan": peak_month_label,
            "puncakJumlah": month_counts[peak_idx],
        },
        "wilayah": {
            "labels": region_labels,
            "values": region_values,
            "details": region_details,
        },
        "kedalaman": {
            "labels": DEPTH_LABELS,
            "values": depth_values,
            "details": depth_details,
        },
        "tahunan": {
            "labels": [str(y) for y in years],
            "rendah": [per_year_mag[y]["4.5-4.9"] for y in years],
            "sedang": [per_year_mag[y]["5.0-5.9"] for y in years],
            "besar": [per_year_mag[y][">=6.0"] for y in years],
            "details": year_details,
        },
    }


views = {
    "all": aggregate(records, "M ≥ 4,5"),
    "m5": aggregate([r for r in records if r["mag"] >= 5.0], "M ≥ 5,0"),
    "m6": aggregate([r for r in records if r["mag"] >= 6.0], "M ≥ 6,0"),
}

out = {
    "meta": {
        "sumber": "USGS Earthquake Catalog (ComCat)",
        "url": "https://earthquake.usgs.gov/fdsnws/event/1/",
        "kriteria": "Magnitudo ≥ 4,5; wilayah Indonesia (95–141 BT, 11 LS – 6 LU); 1 Januari 2020 – 14 Desember 2026 (WIB)",
        "diakses": "14 Desember 2026",
        "mentah": len(src["features"]),
        "total": len(records),
    },
    "views": views,
}

with open("data.js", "w", encoding="utf-8") as fh:
    fh.write("const DATA = %s;\n" % json.dumps(out, ensure_ascii=False, separators=(",", ":")))

print("Selesai menulis data.js")
