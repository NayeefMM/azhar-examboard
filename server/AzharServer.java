import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;

public class AzharServer {
    private static final Map<String, String> MIME_TYPES = Map.ofEntries(
        Map.entry(".html", "text/html; charset=utf-8"),
        Map.entry(".css", "text/css; charset=utf-8"),
        Map.entry(".js", "application/javascript; charset=utf-8"),
        Map.entry(".json", "application/json; charset=utf-8"),
        Map.entry(".svg", "image/svg+xml"),
        Map.entry(".png", "image/png"),
        Map.entry(".ico", "image/x-icon")
    );

    public static void main(String[] args) throws IOException {
        int port = 8080;
        if (args.length > 0) {
            try { port = Integer.parseInt(args[0]); } catch (NumberFormatException ignored) {}
        }

        Path root = Paths.get("").toAbsolutePath().normalize();
        Path dbFile = root.resolve("data").resolve("db.json");

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);

        server.createContext("/api/state", exchange -> {
            String method = exchange.getRequestMethod();
            if ("GET".equalsIgnoreCase(method)) {
                if (Files.exists(dbFile)) {
                    byte[] bytes = Files.readAllBytes(dbFile);
                    sendResponse(exchange, 200, "application/json; charset=utf-8", bytes);
                } else {
                    sendResponse(exchange, 200, "application/json; charset=utf-8", "{}".getBytes(StandardCharsets.UTF_8));
                }
            } else if ("PUT".equalsIgnoreCase(method)) {
                byte[] body = exchange.getRequestBody().readAllBytes();
                Files.createDirectories(dbFile.getParent());
                Files.write(dbFile, body);
                sendResponse(exchange, 200, "application/json; charset=utf-8", "{\"ok\":true}".getBytes(StandardCharsets.UTF_8));
            } else {
                sendResponse(exchange, 405, "text/plain; charset=utf-8", "Method Not Allowed".getBytes(StandardCharsets.UTF_8));
            }
        });

        server.createContext("/", exchange -> {
            String rawPath = exchange.getRequestURI().getPath();
            if (rawPath == null || rawPath.equals("/")) rawPath = "/index.html";

            Path target = root.resolve(rawPath.substring(1)).normalize();
            if (!target.startsWith(root) || !Files.exists(target) || Files.isDirectory(target)) {
                sendResponse(exchange, 404, "text/plain; charset=utf-8", "Not Found".getBytes(StandardCharsets.UTF_8));
                return;
            }

            String filename = target.getFileName().toString().toLowerCase();
            String mime = "application/octet-stream";
            int dot = filename.lastIndexOf('.');
            if (dot >= 0) {
                mime = MIME_TYPES.getOrDefault(filename.substring(dot), mime);
            }
            byte[] bytes = Files.readAllBytes(target);
            sendResponse(exchange, 200, mime, bytes);
        });

        server.setExecutor(null);
        server.start();
        System.out.println("Azhar Exam Board Server running at http://127.0.0.1:" + port);
    }

    private static void sendResponse(HttpExchange exchange, int status, String contentType, byte[] data) throws IOException {
        exchange.getResponseHeaders().set("Content-Type", contentType);
        exchange.getResponseHeaders().set("Cache-Control", "no-store");
        exchange.sendResponseHeaders(status, data.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(data);
        }
    }
}
