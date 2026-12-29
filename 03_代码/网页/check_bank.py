"""从项目实际题库核对标准答案、可接受写法和每个干扰项。不联网。"""
import json

from server import PAGE, review


def questions():
    for path in (PAGE.parent / "02_题库" / "同类练习").glob("*.json"):
        for q in json.loads(path.read_text(encoding="utf-8")):
            yield q["id"], q
            yield q["id"] + "-v", q["variant"]


def grade(q, answer):
    entry = {"question_type": "choice" if q["kind"] in ("choice", "multi", "judge") else "fill_in_blank",
             "options": dict(zip("ABCDEFGH", q.get("options", []))), "correct_answer": q["answer"]}
    return review({"entry": entry, "blanks": q.get("blanks"), "multi": q["kind"] == "multi", "accepts": q.get("accepts", []),
                   "numeric": q.get("numeric", False), "answer": answer})["ok"]


if __name__ == "__main__":
    count = 0
    for qid, question in questions():
        expected = question["answer"]
        for good in [expected, *question.get("accepts", [])]:
            assert grade(question, good), (qid, good)
        if question.get("blanks"):
            for i, options in enumerate(question["blanks"]):
                for word in options:
                    answer = expected.split("␟")
                    answer[i] = word
                    assert grade(question, "␟".join(answer)), (qid, i, word)
        wrong = "ABCDEFGH"[:len(question["options"])] if "options" in question else ["unrelated", *question.get("mistakes", {})]
        if question["kind"] == "multi":
            from itertools import combinations
            wrong = ["".join(c) for n in range(1,len(wrong)+1) for c in combinations(wrong,n)]
        for bad in wrong:
            if bad != expected:
                assert not grade(question, bad), (qid, bad)
        if qid == "b-03-2":
            assert not grade(question, "27"), "Leading zeros must be preserved"
        count += 1
    print("Verified keys, distractors and aliases:", count)
