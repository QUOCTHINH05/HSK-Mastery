from typing import Annotated, Literal

from pydantic import Field, StringConstraints

from app.schemas.ai import InputModel

WordText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)]
Sentence = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=180)]


class QuizRequest(InputModel):
    hsk_level: int = Field(default=1, ge=1, le=5)
    count: int = Field(default=3, ge=1, le=3)
    kind: Literal["meaning", "fill_blank"] = "meaning"
    words: list[WordText] = Field(default_factory=list, max_length=12)


class GeneratedQuestion(InputModel):
    target_word: WordText
    sentence: Sentence
    sentence_translation: Sentence
    explanation: Sentence


class GeneratedQuiz(InputModel):
    questions: list[GeneratedQuestion] = Field(min_length=1, max_length=3)


class VocabularyWord(InputModel):
    word: str
    pinyin: str
    meaning: str
    english: str
    level: int


class QuizQuestion(InputModel):
    id: str
    prompt: str
    options: list[str]
    answer_index: int
    sentence: str
    sentence_translation: str
    explanation: str
    vocabulary: VocabularyWord


class QuizData(InputModel):
    hsk_level: int
    kind: Literal["meaning", "fill_blank"]
    questions: list[QuizQuestion]
    review_notice: str = "Câu ví dụ và giải thích do AI tạo; hãy đối chiếu khi có nhiều cách hiểu."
