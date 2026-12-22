FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY unwritten_brain.py scene.json ./

ENV PYTHONUNBUFFERED=1
# Requires VOQALIZE_CORTEX_URL and VOQALIZE_AGENT_SECRET in host env vars
CMD ["python", "unwritten_brain.py"]
