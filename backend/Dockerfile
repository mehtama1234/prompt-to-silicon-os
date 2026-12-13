FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PTS_DATA_DIR=/app/data

WORKDIR /app

RUN useradd --create-home --shell /usr/sbin/nologin appuser

COPY backend/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

COPY backend/app /app/app
COPY data /app/data

RUN mkdir -p /var/lib/pts && chown -R appuser:appuser /app /var/lib/pts

USER appuser

EXPOSE 8100

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8100"]
