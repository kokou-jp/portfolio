# ==========================================
# Étape 1 : Build React + Vite
# ==========================================
FROM node:22-alpine AS build

WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm ci

# Copier le code source
COPY . .

# Variable d'environnement publique utilisée par Vite
ARG VITE_API_URL

ENV VITE_API_URL=$VITE_API_URL

# Compiler le frontend
RUN npm run build


# ==========================================
# Étape 2 : Serveur Nginx
# ==========================================
FROM nginx:alpine

# Supprimer la configuration Nginx par défaut
RUN rm /etc/nginx/conf.d/default.conf

# Copier la configuration personnalisée
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copier les fichiers compilés
COPY --from=build /app/dist /usr/share/nginx/html

# Port HTTP
EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]