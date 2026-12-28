howmany mount parcha he cha ge tthe pass 
pass validity , pass discunt par visite , revarification the pass number 


One thinks do this software all the busnes like Cafe , hotel , resturan , salon all the busness panle and all dashbord are showing in the deffren deffren subdome like cafe.haylane.in like this ok you undesta propoly the do this . in futer any busnes panle create thn new subdome created ok .
 sudo tee /etc/nginx/sites-available/heylane.conf > /dev/null <<'EOF'
# 1. Backend API (api.heylane.in -> 6003)
server {
    listen 80;
    server_name api.heylane.in;
    client_max_body_size 50M;

    location / {
        proxy_pass http://127.0.0.1:6003;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}

# 2. Public Marketing Site (heylane.in -> 3001)
server {
    listen 80;
    server_name heylane.in www.heylane.in;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}

# 3. Master / Super Admin Panel (admin.heylane.in -> 3005)
server {
    listen 80;
    server_name admin.heylane.in;
    client_max_body_size 50M;

    location /api/ {
        proxy_pass http://127.0.0.1:6003;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
    location /uploads/ {
        proxy_pass http://127.0.0.1:6003;
    }
    location / {
        proxy_pass http://127.0.0.1:3005;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}

# 4. Business Panels (app, business, cafe, hotel, restaurant, salon, hostel, etc. -> 3004)
server {
    listen 80;
    server_name app.heylane.in business.heylane.in cafe.heylane.in hotel.heylane.in restaurant.heylane.in salon.heylane.in pharmacy.heylane.in kirana.heylane.in hostel.heylane.in *.heylane.in;
    client_max_body_size 50M;

    location /api/ {
        proxy_pass http://127.0.0.1:6003;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
    location /uploads/ {
        proxy_pass http://127.0.0.1:6003;
    }
    location / {
        proxy_pass http://127.0.0.1:3004;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
EOF

sudo rm -f /etc/nginx/sites-enabled/*
sudo ln -sf /etc/nginx/sites-available/heylane.conf /etc/nginx/sites-enabled/heylane.conf
sudo nginx -t && sudo systemctl reload nginx