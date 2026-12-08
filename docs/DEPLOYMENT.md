# Production Deployment & DevOps Guide

This guide outlines how to promote the ParkPulse IoT Smart Parking platform from local development to a secure, scalable production environment.

## 1. Architecture Stack for Production

- **Reverse Proxy & SSL**: Nginx / Cloudflare (handling TLS termination, HTTPS, rate-limiting)
- **Application Server**: Gunicorn / uWSGI running multiple worker processes
- **Database Engine**: PostgreSQL 15+ (managed Amazon RDS / Supabase / DigitalOcean Managed DB)
- **Static Assets**: AWS S3 + CloudFront or Netlify / Vercel for the React frontend
- **IoT Security**: WPA3 Wi-Fi, mTLS or HTTPS endpoints with per-device unique API tokens

---

## 2. Production Database Setup (PostgreSQL)

1. Provision PostgreSQL instance:
```sql
CREATE DATABASE smart_parking_production;
CREATE USER smart_parking_user WITH ENCRYPTED PASSWORD 'StrongProductionPassword2026!';
GRANT ALL PRIVILEGES ON DATABASE smart_parking_production TO smart_parking_user;
```

2. Configure `DATABASE_URL` in backend `.env`:
```bash
DATABASE_URL=postgresql://smart_parking_user:StrongProductionPassword2026!@postgres-cluster.internal:5432/smart_parking_production
```

3. Run database migrations:
```bash
flask db init
flask db migrate -m "Production schema baseline"
flask db upgrade
python seed.py
```

---

## 3. WSGI Server Configuration (Gunicorn)

Install `gunicorn` and `psycopg2-binary`:
```bash
pip install gunicorn psycopg2-binary
```

Run backend with 4 asynchronous worker processes:
```bash
gunicorn --workers 4 \
         --bind 0.0.0.0:5001 \
         --access-logfile - \
         --error-logfile - \
         run:app
```

---

## 4. Systemd Service Definition (`/etc/systemd/system/parkpulse-api.service`)

```ini
[Unit]
Description=ParkPulse IoT Smart Parking Flask REST API
After=network.target

[Service]
User=www-data
Group=www-data
WorkingDirectory=/var/www/smart-parking-network/backend
EnvironmentFile=/var/www/smart-parking-network/backend/.env
ExecStart=/var/www/smart-parking-network/backend/venv/bin/gunicorn --workers 4 --bind 127.0.0.1:5001 run:app
Restart=always

[Install]
WantedBy=multi-user.target
```

---

## 5. Nginx Reverse Proxy Configuration

```nginx
server {
    listen 80;
    server_name parking.yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name parking.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/parking.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/parking.yourdomain.com/privkey.pem;

    # Static React Frontend
    location / {
        root /var/www/smart-parking-network/frontend/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Central REST API Proxy
    location /api/ {
        proxy_pass http://127.0.0.1:5001/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
