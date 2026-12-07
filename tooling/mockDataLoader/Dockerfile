FROM python:3.12-slim

WORKDIR /app

COPY tooling/mockDataLoader/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY tooling/mockDataLoader/loader.py .

ENTRYPOINT ["python", "-u", "loader.py"]
