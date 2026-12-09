from typing import List, Dict, Any
import uuid

class TextChunker:
    def __init__(self, chunk_size: int = 400, chunk_overlap: int = 80):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap

    def split_text(self, text: str, metadata: Dict[str, Any]) -> List[Dict[str, Any]]:
        """
        Splits raw text into sliding window chunks with attached context metadata.
        """
        if not text or not text.strip():
            return []

        cleaned_text = " ".join(text.split())
        chunks = []
        start = 0
        text_len = len(cleaned_text)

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
                chunks.append({
                    "id": chunk_id,
                    "text": chunk_content,
                    "metadata": {
                        **metadata,
                        "start_char": start,
                        "end_char": end,
                    }
                })

            start = end - self.chunk_overlap if end < text_len else text_len

        return chunks

chunker = TextChunker()
