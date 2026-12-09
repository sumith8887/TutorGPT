import os
from typing import List, Dict, Any
from ingestion.chunker import chunker
from vector_store.index_manager import vector_store

# Default sample NPTEL & SWAYAM transcripts for instant indexing
SAMPLE_COURSE_DOCUMENTS = [
    {
        "course_id": "11111111-1111-1111-1111-111111111111",
        "lesson_id": "b1111111-1111-1111-1111-111111111111",
        "course_title": "Machine Learning & Deep Learning Fundamentals",
        "lesson_title": "Introduction to Linear Regression & Cost Function",
        "provider": "NPTEL",
        "text": """
        Welcome to Lecture 1 of Machine Learning. Today we discuss Linear Regression. 
        In supervised learning, our dataset consists of input features x and target labels y. 
        Linear regression assumes a linear relationship between input and output. 
        The hypothesis function is written as h_theta(x) = theta_0 + theta_1 * x. 
        To evaluate how well our hypothesis fits the training data, we define the Cost Function J(theta), 
        which computes the Mean Squared Error over all m samples: J(theta_0, theta_1) = 1/(2m) * sum( (h_theta(x^(i)) - y^(i))^2 ).
        Linear regression models continuous target variables using ordinary least squares.
        """
    },
    {
        "course_id": "11111111-1111-1111-1111-111111111111",
        "lesson_id": "b2222222-2222-2222-2222-222222222222",
        "course_title": "Machine Learning & Deep Learning Fundamentals",
        "lesson_title": "Gradient Descent Optimization Algorithm",
        "provider": "NPTEL",
        "text": """
        In this lecture, we derive the gradient descent update rule. 
        Gradient descent iteratively adjusts parameter theta in the direction of steepest decrease of the cost function J. 
        The parameter alpha represents the step size or learning rate. 
        Update rule: theta_j := theta_j - alpha * (d/d_theta_j) J(theta_0, theta_1).
        If alpha is too small, convergence takes a very long time. 
        If alpha is too large, gradient descent can overshoot the minimum and fail to converge or diverge.
        """
    },
    {
        "course_id": "22222222-2222-2222-2222-222222222222",
        "lesson_id": "b3333333-3333-3333-3333-333333333333",
        "course_title": "Database Management Systems & Relational Architecture",
        "lesson_title": "SQL JOIN Operations & Relational Algebra",
        "provider": "SWAYAM",
        "text": """
        Welcome back. Today we examine SQL JOINs. Relational database management systems connect normalized tables 
        through primary keys and foreign keys. An INNER JOIN evaluates join predicates and returns matching rows. 
        A LEFT JOIN ensures all tuples from the left relation are retained, filling missing right attributes with NULL. 
        FULL OUTER JOIN combines left and right outer join semantics.
        Normalization reduces data redundancy through 1NF, 2NF, 3NF, and Boyce-Codd Normal Form (BCNF).
        """
    }
]

def ingest_sample_data() -> Dict[str, Any]:
    """
    Ingests default sample course data into the vector store.
    """
    all_chunks = []
    for doc in SAMPLE_COURSE_DOCUMENTS:
        metadata = {
            "course_id": doc["course_id"],
            "lesson_id": doc["lesson_id"],
            "course_title": doc["course_title"],
            "lesson_title": doc["lesson_title"],
            "provider": doc["provider"]
        }
        chunks = chunker.split_text(doc["text"], metadata)
        all_chunks.extend(chunks)

    vector_store.add_chunks(all_chunks)
    return {
        "status": "success",
        "documents_processed": len(SAMPLE_COURSE_DOCUMENTS),
        "total_chunks_indexed": len(all_chunks)
    }
