"""
Advanced Sports Summarizer Service
Professional multilingual sports summarization engine with:
- MT5 summarization
- Structured sports fact extraction
- Headline generation
- Arabic/French/English support
- Smart fallback system
- Noise cleaning
- Anti-hallucination validation
"""

from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
import torch
import logging
import re

from typing import Dict, List, Optional, Tuple

from .translate_service import translate_text
from langdetect import detect

logger = logging.getLogger(__name__)

# ────────────────────────────────────────────────────────
# CONFIG
# ────────────────────────────────────────────────────────

MODEL_NAME = "google/mt5-small"

_tokenizer = None
_model = None

MAX_SUMMARY_WORDS = 75


# ────────────────────────────────────────────────────────
# MODEL LOADING
# ────────────────────────────────────────────────────────

def get_model() -> Tuple:

    global _tokenizer, _model

    if _model is None:

        try:
            logger.info(f"[SUMMARIZER] Loading {MODEL_NAME}")

            _tokenizer = AutoTokenizer.from_pretrained(
                MODEL_NAME
            )

            _model = AutoModelForSeq2SeqLM.from_pretrained(
                MODEL_NAME
            )

            _model.to("cpu")

            logger.info("[SUMMARIZER] Model ready.")

        except Exception as e:

            logger.error(
                f"[SUMMARIZER] Failed loading model: {e}"
            )

            _model = "FAILED"

    return _tokenizer, _model


# ────────────────────────────────────────────────────────
# LANGUAGE DETECTION
# ────────────────────────────────────────────────────────

def detect_language(text: str) -> str:

    try:
        return detect(text)
    except:
        return "en"


# ────────────────────────────────────────────────────────
# CLEANING
# ────────────────────────────────────────────────────────

def _clean_input_text(text: str) -> str:

    if not text:
        return ""

    text = str(text)

    # Remove URLs
    text = re.sub(r"https?://\S+", "", text)

    # Remove HTML
    text = re.sub(r"<[^>]+>", "", text)

    # Remove image credits
    text = re.sub(
        r"\(.*?(Getty|Reuters|AFP|AP|Photo|Images).*?\)",
        "",
        text,
        flags=re.I
    )

    # Remove journalist names
    text = re.sub(
        r"\b(By|Par)\s+[A-Z][a-z]+\s+[A-Z][a-z]+\b",
        "",
        text
    )

    # Remove score junk
    text = re.sub(
        r"Score:\s*\d+\-\d+",
        "",
        text
    )

    # Remove live tags
    text = re.sub(
        r"^(LIVE|DIRECT|BREAKING|FLASH|ALERTE)\s*[:\-]?\s*",
        "",
        text,
        flags=re.I
    )

    # Remove weird symbols
    text = re.sub(r"[•·▪►■]+", " ", text)

    # Remove duplicate spaces
    text = re.sub(r"\s+", " ", text)

    return text.strip()


def _sanitize_sentence(sentence: str) -> str:

    if not sentence:
        return ""

    sentence = sentence.strip()

    sentence = re.sub(r"\s+", " ", sentence)

    if (
        sentence
        and sentence[-1] not in ".!?"
    ):
        sentence += "."

    return sentence


# ────────────────────────────────────────────────────────
# SPORTS FACT EXTRACTION
# ────────────────────────────────────────────────────────

def _extract_score(text: str) -> Optional[str]:

    patterns = [
        r"\b(\d{1,2})\s*[-–]\s*(\d{1,2})\b",
        r"\b(\d{1,2})\s*:\s*(\d{1,2})\b",
        r"\b(\d{1,2})\s+à\s+(\d{1,2})\b",
    ]

    for pattern in patterns:

        match = re.search(pattern, text)

        if match:
            return f"{match.group(1)}-{match.group(2)}"

    return None


def _extract_teams(text: str) -> List[str]:

    teams = []

    patterns = [
        r"([A-Z][A-Za-z\s]{2,25})\s+(?:vs|vs\.|contre|face à|beats?|defeats?)\s+([A-Z][A-Za-z\s]{2,25})",
    ]

    for pattern in patterns:

        match = re.search(pattern, text)

        if match:

            teams = [
                match.group(1).strip(),
                match.group(2).strip(),
            ]

            break

    return teams[:2]


def _extract_players(text: str) -> List[str]:

    blacklist = {
        "Champions League",
        "Premier League",
        "Real Madrid",
        "Paris Saint",
        "Saint Germain",
        "La Liga",
        "World Cup",
    }

    candidates = re.findall(
        r"\b([A-Z][a-z]+(?:\s[A-Z][a-z]+){1,2})\b",
        text
    )

    players = []

    for c in candidates:

        c = c.strip()

        if (
            c not in blacklist
            and len(c.split()) <= 3
            and c not in players
        ):
            players.append(c)

        if len(players) >= 3:
            break

    return players


def extract_key_facts(text: str) -> Dict:

    return {
        "teams": _extract_teams(text),
        "score": _extract_score(text),
        "players": _extract_players(text),
    }


# ────────────────────────────────────────────────────────
# HEADLINE
# ────────────────────────────────────────────────────────

def _extract_headline(
    text: str,
    title: str = ""
) -> str:

    if title and len(title.strip()) > 8:

        title = re.sub(
            r"\s+",
            " ",
            title
        ).strip()

        words = title.split()

        if len(words) > 14:
            title = " ".join(words[:14]) + "..."

        return title

    sentences = re.split(
        r"(?<=[.!?])\s+",
        text
    )

    for s in sentences:

        s = s.strip()

        if 30 <= len(s) <= 140:
            return s[:120]

    return "Sports Update"


# ────────────────────────────────────────────────────────
# MT5 CLEANING
# ────────────────────────────────────────────────────────

def _remove_mt5_artifacts(text: str) -> str:

    if not text:
        return ""

    text = re.sub(r"<[^>]+>", "", text)

    text = re.sub(r"\.{2,}", ".", text)

    sentences = re.split(
        r"(?<=[.!?])\s+",
        text
    )

    seen = set()
    cleaned = []

    for s in sentences:

        s = s.strip()

        if s and s not in seen:
            seen.add(s)
            cleaned.append(s)

    text = " ".join(cleaned)

    text = re.sub(r"\s+", " ", text)

    return text.strip()


def _repair_summary(text: str) -> str:

    if not text:
        return ""

    text = re.sub(
        r"[,:;]\s*$",
        ".",
        text
    )

    if text[-1] not in ".!?":
        text += "."

    return text.strip()


# ────────────────────────────────────────────────────────
# WORD LIMIT
# ────────────────────────────────────────────────────────

def _enforce_word_limit(
    text: str,
    max_words: int = MAX_SUMMARY_WORDS
) -> str:

    words = text.split()

    if len(words) <= max_words:
        return text

    truncated = " ".join(words[:max_words])

    last_stop = max(
        truncated.rfind("."),
        truncated.rfind("!"),
        truncated.rfind("?"),
    )

    if last_stop > len(truncated) * 0.4:
        return truncated[: last_stop + 1]

    return truncated + "."


# ────────────────────────────────────────────────────────
# VALIDATION
# ────────────────────────────────────────────────────────

def _validate_summary(
    summary: str,
    source_text: str
) -> bool:

    if not summary or len(summary) < 20:
        return False

    words = summary.lower().split()

    if len(set(words)) < 4:
        return False

    source_words = set(
        re.findall(
            r"\w+",
            source_text.lower()
        )
    )

    overlap = sum(
        1 for w in words
        if w in source_words
    )

    if (
        len(words) > 0
        and (overlap / len(words)) < 0.30
    ):
        return False

    return True


# ────────────────────────────────────────────────────────
# FALLBACK
# ────────────────────────────────────────────────────────

def _get_fallback_excerpt(
    text: str,
    max_sentences: int = 2
) -> str:

    if not text:
        return ""

    sentences = re.split(
        r"(?<=[.!?])\s+",
        text.strip()
    )

    clean = []

    for s in sentences:

        s = s.strip()

        if (
            len(s) > 40
            and "http" not in s
            and "Getty" not in s
        ):
            clean.append(
                _sanitize_sentence(s)
            )

    result = " ".join(clean[:max_sentences])

    return _enforce_word_limit(
        result,
        MAX_SUMMARY_WORDS
    )


# ────────────────────────────────────────────────────────
# MT5 GENERATION
# ────────────────────────────────────────────────────────

def _generate_narrative(text: str) -> str:

    tokenizer, model = get_model()

    if model == "FAILED":
        return _get_fallback_excerpt(text)

    try:

        lang = detect_language(text)

        if lang == "fr":
            prompt = f"résumer: {text[:1000]}"

        elif lang == "ar":
            prompt = f"تلخيص: {text[:1000]}"

        else:
            prompt = f"summarize: {text[:1000]}"

        inputs = tokenizer.encode(
            prompt,
            return_tensors="pt",
            max_length=512,
            truncation=True
        )

        output_ids = model.generate(
            inputs,
            max_length=120,
            min_length=45,
            num_beams=6,
            do_sample=True,
            temperature=0.7,
            top_k=50,
            top_p=0.9,
            repetition_penalty=3.5,
            no_repeat_ngram_size=4,
            length_penalty=1.8,
            early_stopping=True,
        )

        raw = tokenizer.decode(
            output_ids[0],
            skip_special_tokens=True
        ).strip()

        cleaned = _remove_mt5_artifacts(raw)

        narrative = _enforce_word_limit(
            cleaned,
            MAX_SUMMARY_WORDS
        )

        narrative = _repair_summary(narrative)

        if not _validate_summary(
            narrative,
            text
        ):
            logger.warning(
                "[SUMMARIZER] Validation failed. Using fallback."
            )

            narrative = _get_fallback_excerpt(text)

        return narrative

    except Exception as e:

        logger.error(
            f"[SUMMARIZER] Generation error: {e}"
        )

        return _get_fallback_excerpt(text)


# ────────────────────────────────────────────────────────
# FORMATTED SUMMARY
# ────────────────────────────────────────────────────────

def _build_formatted_summary(
    headline: str,
    facts: Dict,
    narrative: str,
) -> str:

    # Remove duplicated players
    for player in list(facts.get("players", [])):

        if player.lower() in narrative.lower():
            facts["players"].remove(player)

    parts = []

    # Headline
    if headline:
        parts.append(headline.strip())

    # Facts
    fact_segments = []

    if facts.get("teams"):
        fact_segments.append(
            " vs. ".join(facts["teams"])
        )

    if facts.get("score"):
        fact_segments.append(
            f"Score: {facts['score']}"
        )

    if facts.get("players"):
        fact_segments.append(
            "Players: " +
            ", ".join(facts["players"][:3])
        )

    if fact_segments:
        parts.append(
            " | ".join(fact_segments)
        )

    # Narrative
    if narrative:
        parts.append(narrative.strip())

    return "\n\n".join(parts)


# ────────────────────────────────────────────────────────
# STRUCTURED OUTPUT
# ────────────────────────────────────────────────────────

def generate_structured_summary(
    text: str,
    title: str = ""
) -> Dict:

    clean_text = _clean_input_text(text)

    headline = _extract_headline(
        clean_text,
        title
    )

    facts = extract_key_facts(clean_text)

    narrative = _generate_narrative(
        clean_text
    )

    return {
        "headline": headline,
        "key_facts": facts,
        "summary": narrative,
        "word_count": len(
            narrative.split()
        ),
    }


# ────────────────────────────────────────────────────────
# PUBLIC API
# ────────────────────────────────────────────────────────

def summarize_text(
    text: str,
    title: str = "",
    max_length: int = 120
) -> str:

    if not text:
        return ""

    if len(text.strip()) < 100:
        return _sanitize_sentence(text)

    clean_text = _clean_input_text(text)

    headline = _extract_headline(
        clean_text,
        title
    )

    facts = extract_key_facts(
        clean_text
    )

    narrative = _generate_narrative(
        clean_text
    )

    return _build_formatted_summary(
        headline,
        facts,
        narrative
    )


# ────────────────────────────────────────────────────────
# MULTILINGUAL
# ────────────────────────────────────────────────────────

def summarize_text_multilingual(
    text: str,
    title: str = "",
    max_length: int = 120
) -> Dict[str, str]:

    if not text:
        return {
            "en": "",
            "fr": "",
            "ar": ""
        }

    base_summary = summarize_text(
        text,
        title=title,
        max_length=max_length
    )

    translations = {
        "en": base_summary
    }

    for lang in ["fr", "ar"]:

        try:

            translated = translate_text(
                base_summary,
                lang
            )

            translations[lang] = (
                translated
                if translated
                else base_summary
            )

        except Exception as e:

            logger.warning(
                f"[SUMMARIZER] Translation failed ({lang}): {e}"
            )

            translations[lang] = base_summary

    return translations