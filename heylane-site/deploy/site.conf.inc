# Shared by every server block in nginx.conf (included inside `server { }`).
index index.html;
absolute_redirect off;          # redirects are relative, so they work on any host and any published port
server_name_in_redirect off;
port_in_redirect off;

gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_proxied any;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml application/manifest+json;

include /etc/nginx/deploy/security-headers.conf;

# Hashed build files never change
location /_next/static/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
    include /etc/nginx/deploy/security-headers.conf;
    access_log off;
}

# Unhashed files (photos, maps, icons, brand, og.png): a week
location ~* \.(?:jpg|jpeg|gif|png|ico|svg|webp|avif|woff2?)$ {
    add_header Cache-Control "public, max-age=604800";
    include /etc/nginx/deploy/security-headers.conf;
    access_log off;
}

# Pages and metadata are revalidated on every visit, so a new deploy shows at once
location ~* \.(?:html|json|txt|xml|webmanifest)$ {
    add_header Cache-Control "no-cache";
    include /etc/nginx/deploy/security-headers.conf;
}

# Directory pages (/pricing/). A missing page is a real 404, never the homepage.
location / {
    add_header Cache-Control "no-cache";
    include /etc/nginx/deploy/security-headers.conf;
    try_files $uri $uri/ =404;
}

error_page 404 /404.html;
location = /404.html {
    internal;
}
