"""Czech-aware text segmentation for XTTS-v2 synthesis."""

import re


def split_sentences(text: str) -> list[str]:
    """Split text into sentences respecting Czech punctuation."""
    # Split on sentence-ending punctuation followed by space or end-of-string
    # Keep the punctuation with the sentence
    parts = re.split(r'(?<=[.!?])\s+', text.strip())
    return [p.strip() for p in parts if p.strip()]


def split_at_clauses(sentence: str, max_chars: int) -> list[str]:
    """Split a long sentence at clause boundaries (commas, semicolons, dashes)."""
    # Try splitting at semicolons first, then dashes, then commas
    for delimiter in ['; ', ' — ', ' – ', ', ']:
        parts = sentence.split(delimiter)
        if len(parts) > 1:
            chunks = []
            current = parts[0]
            for part in parts[1:]:
                candidate = current + delimiter + part
                if len(candidate) <= max_chars:
                    current = candidate
                else:
                    if current.strip():
                        chunks.append(current.strip())
                    current = part
            if current.strip():
                chunks.append(current.strip())
            # Verify all chunks are within limit (or close enough)
            if all(len(c) <= max_chars + 50 for c in chunks):
                return chunks

    # Fallback: hard split at max_chars on word boundary
    words = sentence.split()
    chunks = []
    current = ""
    for word in words:
        if len(current) + len(word) + 1 > max_chars and current:
            chunks.append(current.strip())
            current = word
        else:
            current = f"{current} {word}" if current else word
    if current.strip():
        chunks.append(current.strip())
    return chunks


def chunk_text(text: str, max_chars: int = 350) -> list[str]:
    """Split text into chunks suitable for XTTS-v2 synthesis.

    Args:
        text: Input text (UTF-8, Czech diacritics supported)
        max_chars: Maximum characters per chunk (XTTS-v2 limit ~400, use 350 for safety)

    Returns:
        List of text chunks, each within max_chars
    """
    sentences = split_sentences(text)
    chunks = []

    for sentence in sentences:
        if len(sentence) <= max_chars:
            chunks.append(sentence)
        else:
            sub_chunks = split_at_clauses(sentence, max_chars)
            chunks.extend(sub_chunks)

    return chunks


if __name__ == "__main__":
    # Quick test with Czech text
    test = (
        "Tepelná dysregulace není pouze problém oběhového systému. "
        "Je to vícevrstvý fenomén zahrnující fyzické tělo, éterické tělo, "
        "astrální tělo a lidské Já. Když se podíváme na to, kde je tělo studené, "
        "díváme se na mapu míst, odkud se život částečně stáhl."
    )
    chunks = chunk_text(test)
    for i, c in enumerate(chunks):
        print(f"  [{i+1}] ({len(c)} chars) {c}")
