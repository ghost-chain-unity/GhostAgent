FROM node:20
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
ENV STORAGE_DIR=/data/storage
RUN mkdir -p /data/storage
EXPOSE 3001
CMD [ "node", "src/index.js" ]
