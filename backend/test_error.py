from pydantic import BaseModel
import json

class MyModel(BaseModel):
    foo: str

try:
    d = json.loads('{"foo": "bar"}')
    MyModel(**d)
    print("Success")
except Exception as e:
    print(repr(e))
