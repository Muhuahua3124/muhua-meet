# 纯静态镜像：不装 Node，只把本地构建好的 dist/ 塞进 nginx
# 构建必须在项目根目录执行：
#   docker build -f deploy/Dockerfile -t muhua-meet .
#   docker run -d --name muhua-meet -p 8080:80 --restart unless-stopped muhua-meet
FROM nginx:1.27-alpine

RUN rm -f /etc/nginx/conf.d/default.conf

COPY deploy/nginx/docker.conf /etc/nginx/conf.d/muhua.conf
COPY dist/ /usr/share/nginx/html/

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
