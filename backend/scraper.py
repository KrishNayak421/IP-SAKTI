import requests
from bs4 import BeautifulSoup
from urllib.parse import urljoin
from pathlib import Path
import json
import re
import time


# ============================================================
# CONFIGURATION
# ============================================================

BASE_URL = "https://ipindia.gov.in"
START_URL = "https://ipindia.gov.in/acts/patent-rules-2003"

OUTPUT_DIR = Path("data")
OUTPUT_DIR.mkdir(exist_ok=True)

TXT_FILE = OUTPUT_DIR / "patent_rules_2003.txt"
JSON_FILE = OUTPUT_DIR / "patent_rules_2003.json"
ERROR_FILE = OUTPUT_DIR / "scraping_errors.txt"


HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/151.0.0.0 Safari/537.36"
    )
}


session = requests.Session()
session.headers.update(HEADERS)


# ============================================================
# TEXT CLEANING
# ============================================================

def clean_text(text):
    """
    Clean whitespace while preserving paragraph structure.
    """

    text = text.replace("\xa0", " ")

    # Normalize spaces/tabs
    text = re.sub(r"[ \t]+", " ", text)

    # Remove spaces around newlines
    text = re.sub(r" *\n *", "\n", text)

    # Prevent excessive blank lines
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


# ============================================================
# DOWNLOAD PAGE
# ============================================================

def get_page(url):
    """
    Download a webpage and return BeautifulSoup.
    """

    print(f"    -> Opening: {url}")

    response = session.get(
        url,
        timeout=30
    )

    response.raise_for_status()

    return BeautifulSoup(
        response.text,
        "lxml"
    )


# ============================================================
# EXTRACT CHAPTERS
# ============================================================

def extract_chapters(soup):
    """
    Extract every chapter and the rule links contained
    inside its accordion panel.
    """

    chapters = []

    # --------------------------------------------------------
    # Find all chapter accordion buttons
    # --------------------------------------------------------

    chapter_buttons = soup.select(
        "button.accordion-button"
    )

    print(
        f"\nFound {len(chapter_buttons)} chapter sections."
    )

    for button in chapter_buttons:

        # ----------------------------------------------------
        # Chapter number
        # ----------------------------------------------------

        chapter_header = button.select_one(
            ".chapter-header"
        )

        if not chapter_header:
            continue

        header_text = clean_text(
            chapter_header.get_text(
                " ",
                strip=True
            )
        )

        chapter_match = re.search(
            r"CHAPTER\s+(\d+)",
            header_text,
            re.IGNORECASE
        )

        if not chapter_match:
            continue

        chapter_number = chapter_match.group(1)

        # ----------------------------------------------------
        # Chapter title
        # ----------------------------------------------------

        chapter_title_element = button.select_one(
            ".chapter-title"
        )

        if chapter_title_element:

            chapter_title = clean_text(
                chapter_title_element.get_text(
                    " ",
                    strip=True
                )
            )

        else:

            chapter_title = "UNKNOWN"

        print(
            f"\nChapter {chapter_number}: "
            f"{chapter_title}"
        )

        # ----------------------------------------------------
        # Find accordion panel
        # ----------------------------------------------------

        target = button.get(
            "data-bs-target"
        )

        rules = []

        if target:

            panel = soup.select_one(target)

            if panel:

                # ------------------------------------------------
                # IMPORTANT:
                # Find the exact links shown after expanding
                # the chapter.
                # ------------------------------------------------

                rule_links = panel.select(
                    "a[href]"
                )

                print(
                    f"    Found {len(rule_links)} rule links."
                )

                for link in rule_links:

                    href = link.get("href")

                    if not href:
                        continue

                    rule_url = urljoin(
                        BASE_URL,
                        href
                    )

                    rule_title = clean_text(
                        link.get_text(
                            " ",
                            strip=True
                        )
                    )

                    # ------------------------------------------------
                    # Extract rule number from surrounding section
                    # ------------------------------------------------

                    rule_number = extract_rule_number(
                        link
                    )

                    rules.append({

                        "rule_number": rule_number,

                        "rule_title": rule_title,

                        "url": rule_url,

                        "content": ""

                    })

        chapters.append({

            "chapter_number": chapter_number,

            "chapter_title": chapter_title,

            "rules": rules

        })

    return chapters


# ============================================================
# EXTRACT RULE NUMBER
# ============================================================

def extract_rule_number(link):
    """
    Extract Rule number from the HTML surrounding the link.

    Example:

        <a ...>
            Short title and commencement
        </a>

    is usually inside a section whose surrounding text contains:

        Rule 1
    """

    # Look at parent elements progressively
    current = link

    for _ in range(5):

        if current is None:
            break

        text = clean_text(
            current.get_text(
                " ",
                strip=True
            )
        )

        match = re.search(
            r"\bRule\s+([0-9]+[A-Za-z]?(?:-[A-Za-z])?)\b",
            text,
            re.IGNORECASE
        )

        if match:

            return match.group(1)

        current = current.parent

    # --------------------------------------------------------
    # Fallback: extract from URL
    # --------------------------------------------------------

    href = link.get("href", "")

    url_match = re.search(
        r"/rule-([0-9]+)",
        href,
        re.IGNORECASE
    )

    if url_match:

        return url_match.group(1)

    return "UNKNOWN"


# ============================================================
# EXTRACT ACTUAL RULE CONTENT
# ============================================================

def extract_rule_content(soup):
    """
    Extract ONLY the legal content from:

        .chapterDetailsAreaBox
            #sectionBody

    This is the important part for the RAG dataset.
    """

    # --------------------------------------------------------
    # Exact selector from IP India page
    # --------------------------------------------------------

    section_body = soup.select_one(
        ".chapterDetailsAreaBox #sectionBody"
    )

    if not section_body:

        # Fallback in case ID changes
        section_body = soup.select_one(
            "#sectionBody"
        )

    if not section_body:

        print(
            "    !! Could not find #sectionBody"
        )

        return ""

    # --------------------------------------------------------
    # Convert <br> into newlines
    # BEFORE extracting text
    # --------------------------------------------------------

    for br in section_body.find_all("br"):

        br.replace_with("\n")

    # --------------------------------------------------------
    # Extract paragraph-by-paragraph
    # --------------------------------------------------------

    paragraphs = []

    for element in section_body.find_all(
        ["p", "div", "li"]
    ):

        text = element.get_text(
            " ",
            strip=True
        )

        text = clean_text(text)

        if text:

            paragraphs.append(text)

    # --------------------------------------------------------
    # Remove duplicate nested text
    # --------------------------------------------------------

    unique_paragraphs = []

    for paragraph in paragraphs:

        if paragraph not in unique_paragraphs:

            unique_paragraphs.append(
                paragraph
            )

    # --------------------------------------------------------
    # If paragraph extraction failed,
    # use complete text as fallback.
    # --------------------------------------------------------

    if not unique_paragraphs:

        text = section_body.get_text(
            "\n",
            strip=True
        )

        return clean_text(text)

    return "\n\n".join(
        unique_paragraphs
    )


# ============================================================
# SCRAPE ALL RULES
# ============================================================

def scrape_rules(chapters):

    total_rules = sum(
        len(chapter["rules"])
        for chapter in chapters
    )

    completed = 0

    errors = []

    print(
        "\n"
        + "=" * 80
    )

    print(
        f"TOTAL RULES TO SCRAPE: {total_rules}"
    )

    print(
        "=" * 80
    )

    for chapter in chapters:

        print(
            "\n"
            + "#" * 80
        )

        print(
            f"CHAPTER {chapter['chapter_number']} "
            f"— {chapter['chapter_title']}"
        )

        print(
            "#" * 80
        )

        for rule in chapter["rules"]:

            completed += 1

            print(
                f"\n[{completed}/{total_rules}] "
                f"Rule {rule['rule_number']} "
                f"— {rule['rule_title']}"
            )

            try:

                # ------------------------------------------------
                # STEP 1
                # Open the rule URL
                # ------------------------------------------------

                rule_soup = get_page(
                    rule["url"]
                )

                # ------------------------------------------------
                # STEP 2
                # Extract #sectionBody
                # ------------------------------------------------

                content = extract_rule_content(
                    rule_soup
                )

                if not content:

                    raise Exception(
                        "No rule content found"
                    )

                rule["content"] = content

                print(
                    f"    ✓ Extracted "
                    f"{len(content)} characters"
                )

            except Exception as e:

                print(
                    f"    ✗ ERROR: {e}"
                )

                rule["content"] = ""

                errors.append({

                    "chapter": chapter[
                        "chapter_number"
                    ],

                    "rule": rule[
                        "rule_number"
                    ],

                    "title": rule[
                        "rule_title"
                    ],

                    "url": rule[
                        "url"
                    ],

                    "error": str(e)

                })

            # ------------------------------------------------
            # Small delay to avoid hammering the website
            # ------------------------------------------------

            time.sleep(0.5)

    return chapters, errors


# ============================================================
# SAVE JSON
# ============================================================

def save_json(chapters):

    data = {

        "document": "Patent Rules, 2003",

        "source": "Intellectual Property India",

        "source_url": START_URL,

        "chapters": chapters

    }

    with open(
        JSON_FILE,
        "w",
        encoding="utf-8"
    ) as f:

        json.dump(
            data,
            f,
            ensure_ascii=False,
            indent=2
        )

    print(
        f"\n✓ JSON saved to: {JSON_FILE}"
    )


# ============================================================
# SAVE TXT
# ============================================================

def save_txt(chapters):

    with open(
        TXT_FILE,
        "w",
        encoding="utf-8"
    ) as f:

        # ----------------------------------------------------
        # Document header
        # ----------------------------------------------------

        f.write(
            "PATENT RULES, 2003\n"
        )

        f.write(
            "INTELLECTUAL PROPERTY INDIA\n"
        )

        f.write(
            f"Source: {START_URL}\n"
        )

        f.write(
            "\n"
            + "=" * 80
            + "\n\n"
        )

        # ----------------------------------------------------
        # Chapters
        # ----------------------------------------------------

        for chapter in chapters:

            f.write(
                f"CHAPTER {chapter['chapter_number']} "
                f"— {chapter['chapter_title']}\n"
            )

            f.write(
                "=" * 80
                + "\n\n"
            )

            # ------------------------------------------------
            # Rules
            # ------------------------------------------------

            for rule in chapter["rules"]:

                f.write(
                    f"RULE {rule['rule_number']} "
                    f"— {rule['rule_title']}\n"
                )

                f.write(
                    f"URL: {rule['url']}\n"
                )

                f.write(
                    "-" * 80
                    + "\n\n"
                )

                if rule["content"]:

                    f.write(
                        rule["content"]
                    )

                else:

                    f.write(
                        "[CONTENT EXTRACTION FAILED]"
                    )

                f.write(
                    "\n\n"
                    + "-" * 80
                    + "\n\n"
                )

            f.write(
                "\n"
            )

    print(
        f"✓ TXT saved to: {TXT_FILE}"
    )


# ============================================================
# SAVE ERRORS
# ============================================================

def save_errors(errors):

    if not errors:

        print(
            "\n✓ No scraping errors!"
        )

        return

    with open(
        ERROR_FILE,
        "w",
        encoding="utf-8"
    ) as f:

        f.write(
            "IP INDIA PATENT RULES SCRAPING ERRORS\n"
        )

        f.write(
            "=" * 80
            + "\n\n"
        )

        for error in errors:

            f.write(
                f"Chapter: {error['chapter']}\n"
            )

            f.write(
                f"Rule: {error['rule']}\n"
            )

            f.write(
                f"Title: {error['title']}\n"
            )

            f.write(
                f"URL: {error['url']}\n"
            )

            f.write(
                f"Error: {error['error']}\n"
            )

            f.write(
                "\n"
                + "-" * 80
                + "\n\n"
            )

    print(
        f"⚠ {len(errors)} errors logged to: "
        f"{ERROR_FILE}"
    )


# ============================================================
# MAIN
# ============================================================

def main():

    print(
        "\n"
        "============================================================\n"
        "       IP INDIA — PATENT RULES 2003 SCRAPER\n"
        "============================================================\n"
    )

    # --------------------------------------------------------
    # STEP 1
    # Open Patent Rules main page
    # --------------------------------------------------------

    print(
        "STEP 1: Opening Patent Rules page..."
    )

    soup = get_page(
        START_URL
    )

    # --------------------------------------------------------
    # STEP 2
    # Find chapters + rule links
    # --------------------------------------------------------

    print(
        "\nSTEP 2: Extracting chapters and rule links..."
    )

    chapters = extract_chapters(
        soup
    )

    # --------------------------------------------------------
    # STEP 3
    # Display summary
    # --------------------------------------------------------

    print(
        "\n"
        + "=" * 80
    )

    print(
        "CHAPTER SUMMARY"
    )

    print(
        "=" * 80
    )

    for chapter in chapters:

        print(
            f"Chapter {chapter['chapter_number']}: "
            f"{chapter['chapter_title']} "
            f"→ {len(chapter['rules'])} rules"
        )

    # --------------------------------------------------------
    # STEP 4
    # Visit every rule URL
    # --------------------------------------------------------

    print(
        "\nSTEP 3: Scraping individual rule pages..."
    )

    chapters, errors = scrape_rules(
        chapters
    )

    # --------------------------------------------------------
    # STEP 5
    # Save TXT
    # --------------------------------------------------------

    print(
        "\nSTEP 4: Saving TXT..."
    )

    save_txt(
        chapters
    )

    # --------------------------------------------------------
    # STEP 6
    # Save JSON
    # --------------------------------------------------------

    print(
        "\nSTEP 5: Saving JSON..."
    )

    save_json(
        chapters
    )

    # --------------------------------------------------------
    # STEP 7
    # Save errors
    # --------------------------------------------------------

    save_errors(
        errors
    )

    # --------------------------------------------------------
    # DONE
    # --------------------------------------------------------

    print(
        "\n"
        "============================================================"
    )

    print(
        "SCRAPING COMPLETE!"
    )

    print(
        "============================================================"
    )

    print(
        f"\nTXT  → {TXT_FILE}"
    )

    print(
        f"JSON → {JSON_FILE}"
    )

    if errors:

        print(
            f"ERRORS → {ERROR_FILE}"
        )

    print()


if __name__ == "__main__":

    main()