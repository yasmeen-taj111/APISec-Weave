from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.core.intent_graph import generate_intent_graph_data

router = APIRouter(prefix="/graph", tags=["Intent Graph"])

@router.get("")
def get_intent_graph(db: Session = Depends(get_db)):
    """
    Retrieve current Intent Graph data representation.
    Derives nodes, ownership relations, and real access attempt edges from stored audit history.
    """
    return generate_intent_graph_data(db)
