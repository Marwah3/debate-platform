import os
from pathlib import Path
import docx2txt
from langchain_text_splitters import RecursiveCharacterTextSplitter
import chromadb
from chromadb.utils import embedding_functions

print("=== Memulai Proses Ingest Dokumen ke Vector Database ===")

# 1. Konfigurasi sumber dan koleksi
# Skrip ini ada di rag_service/scripts/; korpus di rag_service/data/, database vektor di <root>/chroma_data.
project_dir = Path(__file__).resolve().parents[2]
data_dir = project_dir / "rag_service" / "data"
chroma_dir = Path(os.getenv("CHROMA_DIR", str(project_dir / "chroma_data")))
source_setting = os.getenv("CHROMA_SOURCE_DOCUMENT", "KONTEN DEBAT LENGKAP.docx")
source_path = Path(source_setting)
if not source_path.is_absolute():
    source_path = data_dir / source_path
source_path = source_path.resolve()
source_metadata = source_setting
collection_name = os.getenv("CHROMA_COLLECTION_NAME", "pedoman_debat_arel")
embedding_model_name = os.getenv("CHROMA_EMBEDDING_MODEL", "all-MiniLM-L6-v2")
distance_metric = os.getenv("CHROMA_DISTANCE_METRIC", "cosine").lower()
normalize_embeddings = os.getenv("CHROMA_NORMALIZE_EMBEDDINGS", "false").lower() == "true"
chunk_size = int(os.getenv("CHROMA_CHUNK_SIZE", "600"))
chunk_overlap = int(os.getenv("CHROMA_CHUNK_OVERLAP", "100"))

if distance_metric not in {"cosine", "l2", "ip"}:
    raise ValueError("CHROMA_DISTANCE_METRIC must be cosine, l2, or ip.")
if chunk_size <= 0 or chunk_overlap < 0 or chunk_overlap >= chunk_size:
    raise ValueError("Chunk size must be positive and overlap must be in [0, chunk size).")

if not source_path.exists():
    print(f"Error: File {source_path} tidak ditemukan di folder rag_service/data!")
    raise SystemExit(1)

# 2. Ekstrak teks dari file Word
print("Loading teks dari file Word...")
text_mentah = docx2txt.process(str(source_path))

# 3. Proses Chunking
print("Memotong teks menjadi beberapa fragmen (chunking)...")
text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=chunk_size,
    chunk_overlap=chunk_overlap,
)
chunks = text_splitter.split_text(text_mentah)
print(f"Berhasil memecah materi menjadi {len(chunks)} potongan teks.")

# 4. Setup Database Vektor Lokal (Chroma DB)
print("Menginisialisasi Chroma DB lokal...")
client = chromadb.PersistentClient(path=str(chroma_dir))

print(f"Menyiapkan model embedding ({embedding_model_name})...")
st_ef = embedding_functions.SentenceTransformerEmbeddingFunction(
    model_name=embedding_model_name,
    normalize_embeddings=normalize_embeddings,
)

# Pastikan koleksi yang sudah ada tidak dipakai dengan model atau metrik berbeda.
existing_names = {
    collection.name if hasattr(collection, "name") else collection
    for collection in client.list_collections()
}
if collection_name in existing_names:
    existing_collection = client.get_collection(name=collection_name)
    existing_metric = existing_collection.configuration.get("hnsw", {}).get("space")
    existing_embedding = existing_collection.configuration.get("embedding_function")
    existing_model = getattr(existing_embedding, "model_name", None)
    existing_normalization = getattr(existing_embedding, "normalize_embeddings", None)

    if existing_metric and existing_metric != distance_metric:
        raise ValueError(
            f"Collection {collection_name} uses {existing_metric}, not {distance_metric}. "
            "Create a new collection instead of changing its metric in place."
        )
    if existing_model and existing_model != embedding_model_name:
        raise ValueError(
            f"Collection {collection_name} uses {existing_model}, not {embedding_model_name}. "
            "Use a separate collection for a different embedding model."
        )
    if existing_normalization is not None and existing_normalization != normalize_embeddings:
        raise ValueError(
            f"Collection {collection_name} has normalize_embeddings={existing_normalization}, "
            f"not {normalize_embeddings}. Use a separate collection."
        )

collection = client.get_or_create_collection(
    name=collection_name,
    metadata={
        "hnsw:space": distance_metric,
        "embedding_model": embedding_model_name,
        "normalize_embeddings": normalize_embeddings,
    },
    embedding_function=st_ef
)

# 5. Memasukkan potongan materi ke dalam Vector Database
print("Memasukkan potongan teks dan menghasilkan vektor embedding ke Chroma...")
documents_list = []
metadatas_list = []
ids_list = []

for index, chunk in enumerate(chunks):
    documents_list.append(chunk)
    metadatas_list.append({"source": source_metadata, "chunk_index": index})
    ids_list.append(f"id_chunk_{index}")

# Hapus chunk lama dari sumber yang sama agar hasil ingest tidak bercampur antarversi.
collection.delete(where={"source": source_metadata})
resolved_source_metadata = str(source_path)
if resolved_source_metadata != source_metadata:
    collection.delete(where={"source": resolved_source_metadata})
# Chunk lama yang dibuat saat korpus masih di root project menyimpan path absolut lama
legacy_source_metadata = str(project_dir / source_path.name)
if legacy_source_metadata not in {source_metadata, resolved_source_metadata}:
    collection.delete(where={"source": legacy_source_metadata})

# Push sekaligus ke Chroma DB
collection.add(
    documents=documents_list,
    metadatas=metadatas_list,
    ids=ids_list
)

print(f"Koleksi: {collection_name}; metrik: {distance_metric}; normalisasi: {normalize_embeddings}")
print(f"Jumlah chunk pada koleksi setelah ingest: {collection.count()}")
print("=== PROSES SELESAI! Vector Database Chroma Berhasil Dibuat ===")
print(f"Folder '{chroma_dir}' telah terisi koordinat materi debat kamu.")