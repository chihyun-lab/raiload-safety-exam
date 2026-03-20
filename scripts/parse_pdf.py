#!/usr/bin/env python3
"""
Parse railway safety exam PDFs and output structured JSON data.
Handles 2-column layout by splitting each page at midpoint.
"""

import json
import re
import os
import pdfplumber

# PDF file mapping: (subject_id, exam_id, name) -> filename
PDF_FILES = [
    ("1_교통법규", "2408", "2024년 8월", "1_교통법규_2408.pdf"),
    ("1_교통법규", "2412", "2024년 12월", "1_교통법규_2412.pdf"),
    ("1_교통법규", "2506", "2025년 6월", "1_교통법규_2506.pdf"),
    ("2_교통안전관리론", "2408", "2024년 8월", "2_교통안전관리론_2408.pdf"),
    ("2_교통안전관리론", "2412", "2024년 12월", "2_교통안전관리론_2412.pdf"),
    ("2_교통안전관리론", "2506", "2025년 6월", "2_교통안전관리론_2506.pdf"),
    ("3_철도공학", "2408", "2024년 8월", "3_철도공학_2408.pdf"),
    ("3_철도공학", "2412", "2024년 12월", "3_철도공학_2412.pdf"),
    ("3_철도공학", "2506", "2025년 6월", "3_철도공학_2506.pdf"),
    ("4_열차운전", "2412", "2024년 12월", "4_열차운전_2412.pdf"),
    ("4_열차운전", "2506", "2025년 6월", "4_열차운전_2506.pdf"),
]

SUBJECT_NAMES = {
    "1_교통법규": "교통법규",
    "2_교통안전관리론": "교통안전관리론",
    "3_철도공학": "철도공학",
    "4_열차운전": "열차운전",
}

# Map circled numbers to int (1-4)
CIRCLE_MAP = {"①": 1, "②": 2, "③": 3, "④": 4}


def extract_answers(pdf):
    """Extract answer key from the last page using both table and text parsing."""
    last_page = pdf.pages[-1]
    answers = {}

    # Strategy 1: Extract from tables (handles most PDFs)
    tables = last_page.extract_tables()
    for table in tables:
        # Flatten entire table into a single list of (num, answer) pairs
        # by scanning all cells for number->circle patterns
        all_cells = []
        for row in table:
            all_cells.extend([(c or "").strip() for c in row])

        i = 0
        while i < len(all_cells):
            cell = all_cells[i]
            if cell in CIRCLE_MAP and i > 0:
                prev = all_cells[i - 1]
                try:
                    num = int(prev)
                    answers[num] = CIRCLE_MAP[cell]
                except ValueError:
                    pass
            elif cell:
                # Look ahead for circled answer
                j = i + 1
                while j < len(all_cells) and not all_cells[j]:
                    j += 1
                if j < len(all_cells) and all_cells[j] in CIRCLE_MAP:
                    try:
                        num = int(cell)
                        answers[num] = CIRCLE_MAP[all_cells[j]]
                    except ValueError:
                        pass
            i += 1

    # Strategy 2: Fill in missing answers using text "N ① N+1 ②" inline pattern
    # This handles cases where the table has cells without answers (e.g., every 5th Q)
    text = last_page.extract_text() or ""
    # Scan lines for "num ① num ② ..." patterns
    for line in text.split("\n"):
        line = line.strip()
        tokens = line.split()
        i = 0
        while i + 1 < len(tokens):
            try:
                num = int(tokens[i])
                ans = CIRCLE_MAP.get(tokens[i + 1])
                if ans and num not in answers:
                    answers[num] = ans
                    i += 2
                    continue
            except ValueError:
                pass
            i += 1

    if answers:
        return answers

    # Strategy 3: Parse from "정답" section as positional list
    idx = text.find("정답")
    if idx != -1:
        answer_text = text[idx:]
        circles = re.findall(r"[①②③④]", answer_text)
        if circles:
            for i, c in enumerate(circles):
                answers[i + 1] = CIRCLE_MAP[c]

    return answers


def extract_full_text(pdf):
    """Extract all text from question pages (all except last) using column split."""
    full_text = ""
    # Last page is answers - skip it
    for page in pdf.pages[:-1]:
        mid = page.width / 2
        left = page.crop((0, 0, mid, page.height))
        right = page.crop((mid, 0, page.width, page.height))
        left_text = left.extract_text() or ""
        right_text = right.extract_text() or ""
        full_text += left_text + "\n"
        full_text += right_text + "\n"

    return full_text


def parse_questions(text):
    """
    Parse questions from extracted text.
    Returns list of dicts: {number, text, choices: [str x4]}
    """
    # Normalize whitespace
    text = re.sub(r"\n+", "\n", text)
    lines = text.split("\n")

    questions = []
    current_q = None
    current_section = None  # 'question' or 'choices'
    current_choice_num = 0

    # Pattern for question start: digits followed by period
    q_start = re.compile(r"^(\d+)\.\s*(.*)")
    # Pattern for choice: circled number
    choice_start = re.compile(r"^([①②③④])\s*(.*)")
    # Page number pattern (standalone number)
    page_num = re.compile(r"^\d+$")

    def save_question(q):
        if q and q.get("text") and len(q.get("choices", [])) == 4:
            # Clean up text - join broken lines
            q["text"] = " ".join(q["text"].split())
            q["choices"] = [" ".join(c.split()) for c in q["choices"]]
            questions.append(q)

    for line in lines:
        line = line.strip()
        if not line:
            continue

        # Skip page numbers and headers
        if page_num.match(line):
            continue
        if re.match(r"^제\s*\d+과목", line):
            continue

        # Check for new question
        m = q_start.match(line)
        if m:
            save_question(current_q)
            current_q = {
                "number": int(m.group(1)),
                "text": m.group(2),
                "choices": [],
            }
            current_section = "question"
            current_choice_num = 0
            continue

        # Check for choice
        m = choice_start.match(line)
        if m and current_q is not None:
            choice_text = m.group(2)
            current_q["choices"].append(choice_text)
            current_choice_num = len(current_q["choices"])
            current_section = "choices"
            continue

        # Continuation of current text
        if current_q is not None:
            if current_section == "question":
                current_q["text"] += " " + line
            elif current_section == "choices" and current_choice_num > 0:
                current_q["choices"][-1] += " " + line

    save_question(current_q)
    return questions


def parse_pdf(data_dir, subject_id, exam_id, exam_name, filename):
    """Parse a single PDF file."""
    filepath = os.path.join(data_dir, filename)
    print(f"  Parsing {filename}...")

    with pdfplumber.open(filepath) as pdf:
        answers = extract_answers(pdf)
        text = extract_full_text(pdf)

    questions_raw = parse_questions(text)

    # Merge answers into questions
    questions = []
    for q in questions_raw:
        num = q["number"]
        answer = answers.get(num)
        if answer is None:
            print(f"    WARNING: No answer for question {num}")
            answer = 0
        questions.append(
            {
                "number": num,
                "text": q["text"],
                "choices": q["choices"],
                "answer": answer,
            }
        )

    print(
        f"    -> {len(questions)} questions, {len(answers)} answers in key"
    )

    return {
        "id": exam_id,
        "name": exam_name,
        "questions": questions,
    }


def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_dir = os.path.dirname(script_dir)
    data_dir = os.path.join(project_dir, "data")
    output_dir = os.path.join(project_dir, "public", "data")
    os.makedirs(output_dir, exist_ok=True)

    # Group by subject
    subjects_map = {}
    for subject_id, exam_id, exam_name, filename in PDF_FILES:
        if subject_id not in subjects_map:
            subjects_map[subject_id] = []
        subjects_map[subject_id].append((exam_id, exam_name, filename))

    subjects = []
    for subject_id, exams in subjects_map.items():
        print(f"\nSubject: {subject_id}")
        exam_list = []
        for exam_id, exam_name, filename in exams:
            exam = parse_pdf(data_dir, subject_id, exam_id, exam_name, filename)
            exam_list.append(exam)

        subjects.append(
            {
                "id": subject_id,
                "name": SUBJECT_NAMES[subject_id],
                "exams": exam_list,
            }
        )

    output = {"subjects": subjects}
    output_path = os.path.join(output_dir, "questions.json")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f"\nOutput written to: {output_path}")

    # Summary
    total_q = sum(
        len(exam["questions"])
        for subj in subjects
        for exam in subj["exams"]
    )
    print(f"Total questions: {total_q}")


if __name__ == "__main__":
    main()
