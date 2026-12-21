import json
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs
from pddiktipy import api

PORT = int(os.environ.get("PDDIKTI_PORT", "5001"))

# Optional runtime override if user provides cf_clearance + user_agent
CONFIG = {
    "cf_clearance": os.environ.get(
        "CF_CLEARANCE",
        "by6WX43LLCDtDExLglurZmkf4blJOAQhoswr9jndbSI-1787207508-1.2.1.1-Kh0aE2hY.1_nm6J.4Chf26TjoJMVpizWc4GDRI5l5AulASyi6R.w3IO5LTD1xDf6GwOTGPgGvwpQ5akoy67jHdiq9l3PnNmTMzEZatZU8LnNyD1rs3FMxI_SeDpMnFBh8ZjUHv8H6aLCjLrS0JV88Wb_vtFj8aOVIi5jvPrICXBfeSZiPId0iggCk0vvJxP0J5CFrwudNxvL.PJgURuRXK3HapPBjhELEz8wtS1jEx95C.CFQmeavJ2JYv3L.biH8ecDZ9WskroW4oxqS5oBi3a8jmW8JisfI5DBsJ6PcA3dyd.oA4f.u7yN8gyckPiB5bWBGbyq3LLN.o0q18DHZeaitct6oXwsLTsZlgZW.aYjnNOT9N1_3kRnouYOmkmMPNWvFAKKl9BG2BXizBDO2T1.yCEUM1Lwk6r64_FdAB7VmZQHIuu0W1CCZ5xpiQ56YVtUl7R31tvqfORmQhqTCzzfaSIFNR56LtHG2f41fxnr4zEg7QE..0cjYnlaP6Mcxn9PM6rjefGEVo6RS63_Yw",
    ),
    "user_agent": os.environ.get(
        "CF_USER_AGENT",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36",
    ),
}


def create_client():
    if CONFIG["cf_clearance"] and CONFIG["user_agent"]:
        return api(cf_clearance=CONFIG["cf_clearance"], user_agent=CONFIG["user_agent"])
    return api(auto_cookie=True)


class PddiktiHandler(BaseHTTPRequestHandler):
    def _send_json(self, status_code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)

        if parsed.path == "/health":
            self._send_json(200, {"ok": True, "has_manual_clearance": bool(CONFIG["cf_clearance"])})
            return

        if parsed.path == "/search":
            params = parse_qs(parsed.query)
            raw_query = (params.get("q") or [""])[0].strip()
            if not raw_query:
                self._send_json(400, {"error": "EMPTY_QUERY", "message": "Query nama tidak boleh kosong."})
                return

            final_query = f"{raw_query} universitas sebelas maret"
            try:
                with create_client() as client:
                    results = client.search_mahasiswa(final_query)

                if results is None:
                    self._send_json(
                        403,
                        {
                            "error": "CLOUDFLARE_BLOCKED",
                            "message": (
                                "PDDIKTI memblokir request (Cloudflare). "
                                "Buka https://pddikti.kemdiktisaintek.go.id di browser Anda lalu coba lagi, "
                                "atau masukkan cf_clearance & User-Agent."
                            ),
                        },
                    )
                    return

                if not isinstance(results, list):
                    results = []

                self._send_json(200, results)
            except Exception as exc:
                self._send_json(500, {"error": "SERVER_ERROR", "message": str(exc)})
            return

        self._send_json(404, {"error": "NOT_FOUND"})

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/config":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            try:
                data = json.loads(raw.decode("utf-8"))
            except Exception:
                self._send_json(400, {"error": "INVALID_JSON"})
                return

            CONFIG["cf_clearance"] = (data.get("cf_clearance") or "").strip()
            CONFIG["user_agent"] = (data.get("user_agent") or "").strip()
            self._send_json(200, {"ok": True, "has_manual_clearance": bool(CONFIG["cf_clearance"])})
            return

        self._send_json(404, {"error": "NOT_FOUND"})

    def log_message(self, format, *args):
        print(f"[PDDIKTI-API] {self.address_string()} - {format % args}")


if __name__ == "__main__":
    server = HTTPServer(("127.0.0.1", PORT), PddiktiHandler)
    print(f"[PDDIKTI-API] Listening on http://127.0.0.1:{PORT}")
    server.serve_forever()

