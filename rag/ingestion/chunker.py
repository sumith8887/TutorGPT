from typing import List, Dict, Any
import uuid
from config import settings


class TextChunker:
    def __init__(self, chunk_size: int = settings.CHUNK_SIZE, chunk_overlap: int = settings.CHUNK_OVERLAP):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    def split_text(self, text: str, metadata: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Splits raw text into sliding window chunks with attached context metadata
        and sequential chunk_index.
        """
        if not text or not text.strip():
            return []

        cleaned_text = " ".join(text.split())
        chunks: List[Dict[str, Any]] = []
        start = 0
        text_len = len(cleaned_text)
        chunk_index = int(metadata.get("starting_chunk_index", 0))

        while start < text_len:
            end = min(start + self.chunk_size, text_len)

            # Adjust end to avoid cutting mid-word if possible
            if end < text_len:
                last_space = cleaned_text.rfind(" ", start, end)
                if last_space > start + (self.chunk_size // 2):
                    end = last_space

            chunk_content = cleaned_text[start:end].strip()

            if chunk_content:
                chunk_id = f"chunk-{uuid.uuid4().hex[:8]}"
                chunk_meta = {
                    k: v for k, v in metadata.items() if k != "starting_chunk_index"
                }
                chunk_meta.update({
                    "chunk_index": chunk_index,
                    "start_char": start,
                    "end_char": end,
                })
                chunks.append({
                    "id": chunk_id,
                    "text": chunk_content,
                    "metadata": chunk_meta,
                })
                chunk_index += 1

            if end >= text_len:
                break
            next_start = end - self.chunk_overlap
            start = next_start if next_start > start else end

        return chunks

    def split_pages(self, pages: List[Dict[str, Any]], base_metadata: Dict[str, Any]) -> List[Dict[str, Any]]:
        all_chunks: List[Dict[str, Any]] = []
        running_idx = 0
        for page in pages:
            page_meta = {
                **base_metadata,
                "page_number": page.get("page_number", 1),
                "starting_chunk_index": running_idx,
            }
            page_chunks = self.split_text(str(page.get("text", "")), page_meta)
            all_chunks.extend(page_chunks)
            running_idx += len(page_chunks)
        return all_chunks


chunker = TextChunker()
