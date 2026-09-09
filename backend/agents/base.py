from abc import ABC, abstractmethod
from typing import List, Dict, Any
from agents.context import AgentContext, AgentResult
from agents.llm_provider import LLMProvider
from services.rag_adapter import RAGAdapter

class BaseAgent(ABC):
    def __init__(self):
        self.llm = LLMProvider()
        self.rag = RAGAdapter()
        
    @property
    @abstractmethod
    def name(self) -> str:
        """Name of the agent."""
        pass
        
    @abstractmethod
    async def run(self, context: AgentContext) -> AgentResult:
        """
        Execute the agent's logic based on the context.
        Should return an AgentResult containing rewritten queries and retrieved evidence.
        """
        pass
