FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY pyproject.toml ./
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir "fastapi>=0.115.0" "uvicorn[standard]>=0.32.0" \
       "sqlalchemy>=2.0.35" "pydantic>=2.9.0" "pydantic-settings>=2.6.0" \
       "python-dotenv>=1.0.1" "PyJWT>=2.9.0" "bcrypt>=4.2.0" "websockets>=13.0" \
       "jinja2>=3.1.4" "psycopg[binary]>=3.2.0"

COPY backend ./backend
COPY explorer ./explorer
COPY admin ./admin

RUN mkdir -p /app/data

EXPOSE 8000 8001

CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
