FROM node:22-slim
WORKDIR /src

# Deps first — this layer only rebuilds when package files change
COPY package*.json ./
RUN npm ci --omit=dev


# Then source — editing code only busts these layers, not the install above
COPY /src ./src
COPY /database/entries.json ./database/entries.json


# Drop root privileges (the node image ships a non-root 'node' user)
USER node

ENV NODE_ENV=production
EXPOSE 4000
CMD ["node", "src/server.js"]