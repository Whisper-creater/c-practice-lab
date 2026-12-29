"""从本机 HTTP 入口检验追问和同类题。拦截所有 DeepSeek 调用，不使用真实密钥。"""
from contextlib import closing
from http.client import HTTPConnection
import json
from threading import Thread
from unittest.mock import patch

import server
from check_bank import grade


source = {"topic": "整数除法", "level": 1, "prompt": "计算 9 / 2 的结果。", "why": "整数除法截去小数。"}
question = {"prompt": "表达式 11 / 4 的值是？", "options": ["3", "2.75", "2", "4"], "answer": "C",
            "hint": "留意操作数的类型。", "why": "整数相除结果向零截断，商为 2。",
            "mistakes": {"A": "3 是余数。", "B": "这里没有浮点操作数。", "D": "4 是除数。"}}


def post(data, token="Bearer test-tab", path="/api/variant"):
    headers = {"Content-Type": "application/json", "Origin": f"http://{server.HOST}:{httpd.server_port}"}
    if token is not None:
        headers["Authorization"] = token
    with closing(HTTPConnection(server.HOST, httpd.server_port, timeout=5)) as conn:
        conn.request("POST", path, json.dumps(data).encode(), headers)
        reply = conn.getresponse()
        body = reply.read().decode()
        assert "test-tab" not in body and "test-env" not in body
        return reply.status, [json.loads(line) for line in body.splitlines()]


def response(q):
    return {"choices": [{"finish_reason": "stop", "message": {"content": json.dumps(q)}}]}


if __name__ == "__main__":
    with server.ThreadingHTTPServer((server.HOST, 0), server.Handler) as httpd, \
            patch.object(server, "KEY", ""), patch.object(server.requests, "post") as send:
        Thread(target=httpd.serve_forever, daemon=True).start()
        assert post(source, None)[0] == 503
        server.KEY = "test-env"
        assert post(source, "Bearer invalid key")[0] == 400
        assert post({**source, "topic": ""})[0] == 400
        send.assert_not_called()
        reply = send.return_value.__enter__.return_value
        reply.status_code = 200
        reply.json.return_value = response({**question, "id": "ignored"})
        assert post({**source, "messages": ["private"]}) == (200, [question])
        call = send.call_args.kwargs
        assert call["headers"]["Authorization"] == "Bearer test-tab" and not call["allow_redirects"]
        payload = call["json"]
        assert json.loads(payload["messages"][1]["content"]) == source
        assert payload["response_format"]["type"] == "json_object"
        for key in "ABCD":
            assert grade({**question, "kind": "choice"}, key) == (key == question["answer"])
        assert post({**source, "avoid": [question["prompt"]]})[0] == 502
        for bad in ({"answer": "Z"}, {"options": ["1"] * 4}, {"mistakes": {}}, {"hint": ""}):
            reply.json.return_value = response({**question, **bad})
            assert post(source)[0] == 502
        reply.status_code = 401
        assert "API Key" in post(source)[1][0]["error"]
        reply.status_code = 200
        reply.iter_lines.return_value = [b'data: {"choices":[{"delta":{"content":"ok"}}]}', b'data: [DONE]']
        chat = {"followup_question_context": {}, "messages": [{"role": "user", "content": "请给提示"}]}
        for token, expected in ((None, "test-env"), ("Bearer test-tab", "test-tab")):
            assert post(chat, token, "/api/chat") == (200, [{"text": "ok"}, {"done": True}])
            assert send.call_args.kwargs["headers"]["Authorization"] == "Bearer " + expected
        send.side_effect = server.requests.Timeout("test-tab")
        assert post(source)[0] == 502
        httpd.shutdown()
    print("模拟 DeepSeek 通过：密钥隔离、生成、去重、判题、追问与错误处理。")
