FROM node:18-alpine
WORKDIR /app
COPY . .
RUN cd server && npm ci --only=production
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server/server.js"]
