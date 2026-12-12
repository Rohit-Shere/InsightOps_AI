import langchain
import langchain_core
import langgraph

print("LangChain:", langchain.__version__)
print("LangChain Core:", langchain_core.__version__)
# print("LangGraph:", langgraph.__version__)

from langchain.agents import create_agent
from langchain_google_genai import ChatGoogleGenerativeAI

print("All imports successful!")