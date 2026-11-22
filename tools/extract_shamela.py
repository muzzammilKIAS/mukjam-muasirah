#!/usr/bin/env python3
"""
Ekstrak keseluruhan teks «معجم اللغة العربية المعاصرة» (Dr. Ahmad Mukhtar 'Umar)
daripada pangkalan data Shamela tempatan (book_id=29511) dan bina data web luar talian:
  - data/meta.js
  - data/indeks.js
  - data/bab_01.js .. data/bab_28.js
"""
import subprocess, json, glob, sqlite3, os, re, time, collections

BASE_DIR = "/Users/sufyanthawry/Desktop/Mukjam lugah muasiroh"
DATA_DIR = os.path.join(BASE_DIR, "data")
os.makedirs(DATA_DIR, exist_ok=True)

ROOT = "/Users/sufyanthawry/Library/Application Support/Shamela"
JRE = f"{ROOT}/app/mac/arm64/jre/2/bin/java"
JARS = sorted(glob.glob(f"{ROOT}/app/lucene/2/*.jar"))
HELPER = "/Users/sufyanthawry/Desktop/03 PROJEK & PERISIAN/MCP_RUJUKAN_ISLAM/shamela-mcp/helper/shamela-helper.jar"
CP = ":".join(JARS + [HELPER])

HAR = re.compile(r"[ً-ٰٟـ]")
TAG_RE = re.compile(r"<[^>]+>")

def strip_h(s):
    return HAR.sub("", s or "")

def norm_c(s):
    s = re.sub(r"[أإآٱ]", "ا", s)
    s = s.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    return s

def norm(s):
    return norm_c(strip_h(s)).strip()

LETTERS = [
    (1, "أ", "الهمزة"),
    (2, "ب", "الباء"),
    (3, "ت", "التاء"),
    (4, "ث", "الثاء"),
    (5, "ج", "الجيم"),
    (6, "ح", "الحاء"),
    (7, "خ", "الخاء"),
    (8, "د", "الدال"),
    (9, "ذ", "الذال"),
    (10, "ر", "الراء"),
    (11, "ز", "الزاي"),
    (12, "س", "السين"),
    (13, "ش", "الشين"),
    (14, "ص", "الصاد"),
    (15, "ض", "الضاد"),
    (16, "ط", "الطاء"),
    (17, "ظ", "الظاء"),
    (18, "ع", "العين"),
    (19, "غ", "الغين"),
    (20, "ف", "الفاء"),
    (21, "ق", "القاف"),
    (22, "ك", "الكاف"),
    (23, "ل", "اللام"),
    (24, "م", "الميم"),
    (25, "ن", "النون"),
    (26, "ه", "الهاء"),
    (27, "و", "الواو"),
    (28, "ي", "الياء"),
]

DOMAINS = [
    ("بغ", "البلاغة", "Balaghah & Retorik"),
    ("جب", "الجبر والإحصاء", "Algebra & Statistik"),
    ("جد", "التجويد", "Ilmu Tajwid"),
    ("جر", "التجارة", "Perdagangan"),
    ("جغ", "الجغرافيا", "Geografi"),
    ("جو", "البيئة والجيولوجيا", "Alam Sekitar & Geologi"),
    ("حد", "الحديث", "Ulum al-Hadith"),
    ("حس", "الحاسبات والمعلومات", "Komputer & Teknologi Maklumat"),
    ("حن", "الحيوان", "Zoologi (Haiwan)"),
    ("حي", "الأحياء", "Biologi"),
    ("دب", "الآداب", "Kesusasteraan"),
    ("دن", "الديانات", "Agama & Kepercayaan"),
    ("رض", "الرياضة والتربية البدنية", "Sukan & Pendidikan Jasmani"),
    ("رع", "الزراعة", "Pertanian"),
    ("سة", "السياسة", "Sains Politik"),
    ("سف", "الفلسفة والتصوُّف", "Falsafah & Tasawuf"),
    ("سق", "الموسيقى", "Muzik"),
    ("سك", "العلوم العسكرية", "Sains Ketenteraan"),
    ("شر", "التشريح", "Anatomi"),
    ("طب", "الطب", "Perubatan"),
    ("عر", "العروض", "Ilmu 'Arud & Puisi"),
    ("فز", "الطبيعة والفيزياء", "Fizik & Sains Alam"),
    ("فق", "الفقه", "Fiqh & Perundangan Islam"),
    ("فك", "الفلك", "Astronomi & Falak"),
    ("فن", "الثقافة والفنون", "Kebudayaan & Kesenian"),
    ("قص", "الاقتصاد", "Ekonomi"),
    ("قن", "القانون", "Undang-undang"),
    ("كم", "الكيمياء والصيدلة", "Kimia & Farmasi"),
    ("لغ", "العلوم اللغوية", "Linguistik"),
    ("مع", "علوم الاجتماع", "Sosiologi"),
    ("نت", "النبات", "Botani (Tumbuhan)"),
    ("نح", "النحو والصرف", "Nahu & Saraf"),
    ("نف", "علوم النفس", "Psikologi"),
    ("هس", "الهندسة", "Kejuruteraan"),
]
DOMAIN_CODES = {c for c, _, _ in DOMAINS}
DOMAIN_RE = re.compile(r"\((" + "|".join(re.escape(c) for c in DOMAIN_CODES) + r")\)")

CHAPTER_STARTS = [
    (1, 42), (2, 1244), (3, 2919), (4, 3357), (5, 3699), (6, 4869), (7, 6846),
    (8, 8320), (9, 9353), (10, 9755), (11, 11546), (12, 12337), (13, 14192), (14, 15775),
    (15, 16861), (16, 17308), (17, 18002), (18, 18157), (19, 19908), (20, 20895), (21, 22272),
    (22, 23878), (23, 25082), (24, 26124), (25, 27380), (26, 29602), (27, 30715), (28, 32104),
]

def chapter_for_page_id(pid):
    b = 1
    for ch, start in CHAPTER_STARTS:
        if pid >= start:
            b = ch
        else:
            break
    return b

def main():
    t0 = time.time()
    conn = sqlite3.connect(f"{ROOT}/database/book/511/29511.db")
    cur = conn.cursor()
    page_meta = {}
    for pid, part, pg in cur.execute("SELECT id, part, page FROM page"):
        page_meta[pid] = (int(part) if part and str(part).isdigit() else 1, int(pg) if pg else 1)

    p = subprocess.Popen(
        [JRE, "--enable-native-access=ALL-UNNAMED", "--add-modules=jdk.incubator.vector", "-cp", CP, "ws.shamela.mcp.Main", ROOT],
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True
    )
    req_id = 0
    def req(cmd, args):
        nonlocal req_id
        req_id += 1
        sid = str(req_id)
        p.stdin.write(json.dumps({"id": sid, "cmd": cmd, "args": args}) + "\n")
        p.stdin.flush()
        while True:
            line = p.stdout.readline()
            if not line:
                raise RuntimeError("Helper closed unexpectedly")
            d = json.loads(line)
            if d.get("id") == sid:
                return d

    all_pages = {}
    TOTAL = 32341
    BATCH = 500
    for start in range(1, TOTAL + 1, BATCH):
        end = min(TOTAL, start + BATCH - 1)
        res = req("get_pages_batch", {"book_id": 29511, "page_ids": list(range(start, end + 1))})
        for r in res["data"]["results"]:
            all_pages[r["page_id"]] = (r.get("body") or "").replace("\r\n", "\n").replace("\r", "\n")

    p.terminate()

    intro_sections = []
    for pid in range(2, 42):
        raw = all_pages.get(pid, "")
        clean = TAG_RE.sub("", raw).strip()
        if clean:
            part, pg = page_meta.get(pid, (1, 1))
            intro_sections.append({"page_id": pid, "hlm": pg, "teks": clean})

    entries = []
    by_bab = collections.defaultdict(list)
    domain_counts = collections.Counter()
    root_line_re = re.compile(r"^[٠-٩0-9]+\s*-\s*(.+)$")

    for pid in range(42, TOTAL + 1):
        raw = all_pages.get(pid, "")
        clean = TAG_RE.sub("", raw).strip()
        lines = [ln.strip() for ln in clean.split("\n") if ln.strip()]
        bab = chapter_for_page_id(pid)
        part, hlm = page_meta.get(pid, (1, 1))

        root_spaced = ""
        root_num = ""
        body_start = 0
        for idx_ln, ln in enumerate(lines[:4]):
            m = root_line_re.match(ln)
            if m:
                root_spaced = m.group(1).strip()
                root_num = ln.split("-")[0].strip()
                body_start = idx_ln + 1
                break

        if not root_spaced and lines:
            root_spaced = lines[0]
            body_start = 1

        # Remove tatweel from root (e.g. "هـ د ي" -> "ه د ي")
        root_spaced = re.sub(r"\s+", " ", root_spaced.replace("ـ", "")).strip()
        root_compact = root_spaced.replace(" ", "")

        body_lines = lines[body_start:]
        body_text = "\n".join(body_lines).strip()
        if not body_text:
            body_text = clean

        first_line = body_lines[0] if body_lines else clean
        head_baris = ""
        kat = ""
        m_bracket = re.match(r"^([^\[\]:•°\n]{1,95}?)\s*\[([^\[\]]+)\]", first_line)
        if m_bracket:
            head_baris = m_bracket.group(1).strip()
            kat = m_bracket.group(2).strip()
            if strip_h(kat) == "كلمة وظيفية":
                kat = "كلمة وظيفية"
        else:
            # Verb entry
            first_clause = re.split(r"[،:\n•°(]", first_line)[0].strip()
            tokens = first_clause.split()
            # Remove mudari' tokens at the end (e.g. "يرأب" or "يرجح ويرجح")
            while len(tokens) > 1 and strip_h(tokens[-1]).startswith(("وي", "ي")):
                tokens.pop()
            if len(tokens) >= 2 and "/" not in first_clause:
                head_baris = tokens[0]
            else:
                head_baris = " ".join(tokens)
            kat = "فعل"

        head_baris = head_baris.strip(" :،-")
        head_plain = strip_h(head_baris)

        # Find domain codes in entry body
        doms = sorted(set(DOMAIN_RE.findall(strip_h(body_text))))
        for dcode in doms:
            domain_counts[dcode] += 1

        idx_in_bab = len(by_bab[bab]) + 1
        entry_id = f"{bab}.{idx_in_bab}"

        ent = {
            "id": entry_id,
            "pid": pid,
            "bab": bab,
            "jilid": part,
            "hlm": hlm,
            "kata": head_plain,
            "kata_berbaris": head_baris,
            "akar": root_compact,
            "akar_jarak": root_spaced,
            "no_akar": root_num,
            "jenis": kat,
            "bidang": ",".join(doms),
            "teks": body_text,
        }
        entries.append(ent)
        by_bab[bab].append(ent)

    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(",", ":"))
    idx_arr = []
    for b in sorted(by_bab):
        L = by_bab[b]
        for x in L:
            # [id, kata, kata_berbaris, akar, akar_jarak, jenis, hlm, jilid, bidang]
            row = [
                x["id"],
                x["kata"],
                x["kata_berbaris"],
                x["akar"],
                x["akar_jarak"],
                x["jenis"],
                x["hlm"],
                x["jilid"],
            ]
            if x["bidang"]:
                row.append(x["bidang"])
            idx_arr.append(row)
        with open(os.path.join(DATA_DIR, f"bab_{b:02d}.js"), "w", encoding="utf-8") as f:
            f.write(f"MJ_LOAD('bab',{b},{J([x['teks'] for x in L])});\n")

    meta = {
        "kitab": "معجم اللغة العربية المعاصرة",
        "pengarang": "د. أحمد مختار عبد الحميد عمر (ت ١٤٢٤هـ) بمساعدة فريق عمل",
        "penerbit": "عالم الكتب، القاهرة — الطبعة الأولى، ١٤٢٩هـ / ٢٠٠٨م",
        "pdf": "معجم اللغة العربية المعاصرة (1).pdf",
        "jumlah": len(entries),
        "akar": len({x["akar_jarak"] for x in entries if x["akar_jarak"]}),
        "tarikh": "2026-11-22",
        "bab": [
            {"bab": b_num, "huruf": h_char, "nama": h_name, "n": len(by_bab[b_num])}
            for b_num, h_char, h_name in LETTERS
        ],
        "bidang": [
            {"kod": c, "ar": ar, "ms": ms, "n": domain_counts[c]}
            for c, ar, ms in DOMAINS if domain_counts[c] > 0
        ],
        "pengenalan": intro_sections,
    }

    with open(os.path.join(DATA_DIR, "meta.js"), "w", encoding="utf-8") as f:
        f.write("window.MJ_META=" + J(meta) + ";\n")

    with open(os.path.join(DATA_DIR, "indeks.js"), "w", encoding="utf-8") as f:
        f.write("window.MJ_IDX=" + J(idx_arr) + ";\n")

    print(f"Done in {time.time()-t0:.1f}s! Domains found: {len(meta['bidang'])}, total domain tags: {sum(domain_counts.values())}")
    for d in sorted(meta["bidang"], key=lambda x: -x["n"])[:10]:
        print(f"  ({d['kod']}) {d['ar']} / {d['ms']}: {d['n']} entri")

if __name__ == "__main__":
    main()
