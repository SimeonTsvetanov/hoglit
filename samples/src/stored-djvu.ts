// A book of three scanned pages as DjVu. No program of ours can pack one, so it lies here as the programs of DjVuLibre 3.5.28 made it.
// - Page 1, 240 by 320 points on yellow paper: five lines of eight signs, the first line red and the others dark blue. Behind it stands the
//   text "The light-", "house was", "dark.", and after a gap "It was late.", each line with its place.
// - Page 2, a photo that lay on its side: turned to the left as it is read, it is 320 by 240, orange above and blue below.
// - Page 3: the signs of page 1 in black on white, with two paragraphs, "Море и небе." and "Край."
// Its title is "The sea", by "Mira Hill" and "Ivo Penev". Its contents: "One" (page 1), in it "The storm" (2), "Two" (3) and "Elsewhere",
// which leads to a site.

const BOOK =
  "QVQmVEZPUk0AAAlTREpWTURJUk0AAABCgQAEAAAAqgAAAhoAAAJsAAAIlP//yb+KIvSnc88mgFsz3Zpk6/EwFg7zek0kQg1somHGKAkgrboId7rNb+xo" +
  "iaCJTkFWTQAAAEj//6X+hphOBmaxl1tCJHyUx+qIOwgvQljfSBGFY9Wjtj1nhyIEF2q7hGWmYwNno0m4gQuHLP9Wa7qkB2oCDmPgq/YsVBwaatpGT1JN" +
  "AAABaERKVlVJTkZPAAAACgDwAUAYAGQAFgFJTkNMAAAAD3NoYXJlZF9hbm5vLmlmZgBTamJ6AAAAMoCO0yqUVOLRAQKU2wN6tCsCUStB54BPoJcaMntq" +
  "uv7cjYeo7Oz+hWWY7C3nv09fNf9hRkdiegAAABWAAAIeHrQ8FBQAACj//67f9VhQAT8AQkc0NAAAADcASAECAFAAa4r/j9YVUv0pn4+Wein///w+JNrY" +
  "AC/IfrPv//////////+T/qV5+d9qVCSNjI5/AEJHNDQAAAAHAQv//5Sr1wBCRzQ0AAAACAIK//8NXd4/Qkc0NAAAAAQDCv//VFhUegAAAG7//zeIu/fX" +
  "NH5r2MHYN+NWKgpmOgQE97Ekvp2ndqHnpOIzxkukQcmRyR6P0u4YnASXMo2ziFPWommZ6M8mzIGoDoJUQnuLfUnXjYkElvEIZl/VRIjXyO1W8z0wH+q0" +
  "aBFKJ7trmAI+Bt3a7E8AaEZPUk0AAABJREpWSUFOVHoAAAA9//+++oGvQTCsrs4qa7mkTb79Oo8hEb0mZXl3ZYT44rnxKJfuC1R9EsYJWlqDQrNaI03a" +
  "VchoWZHolnjjfwBGT1JNAAAGIERKVlVJTkZPAAAACgDwAUAYAGQAFgZJTkNMAAAAD3NoYXJlZF9hbm5vLmlmZgBCRzQ0AAAB2QBKAQIA8AFAiv/+EAe+" +
  "mlfhXBgbgcYhGTOzBgbya2R5Zws9FDXp7sYbJQkyi80JvcNhgZZkpq/Fb/L5Y1kDkQFkMdcaN1UZob2DGRMZ9edPlbupjSost48W5cuXHLf4mNqVlgnK" +
  "ywKH0yL7Yb7vsHHTs4ine2/////2bhhi38N71u9rXRmG2NxY+92G77CXnS71qx1jiPtsVP0StiQWJ/TUTTl6cvTl6cvXIB//////vTwOO3IYZDDIYZDD" +
  "IYZDDIYZDTHGzOEhZIWSFkhZIWSFkhZH9XeUByfDk1UEv1wkophWAP8ZBINkIQqN7qWdr4k00KlMdLtpeOuhp4WmuqKSa60uprsJ8TXTZQsUyCWl/XFB" +
  "HElw9volxYEsFcyJzdTqkKNmnoY8BjT0v//0/v0qYREoHujrRI2jY9bnwY/puhCgyp/3cKRTdLSW1fE48lk+1uQ43ZaPXZ8TLCPCtHkxqarbKErq7ktK" +
  "T6dWZCYABJ0469FbpNNLIZtnZqwklQ2PAf82+F93k3wvu8m+F93k3wvu8m+HwiXiW98NTR9WhggqpCoPFvcr2Tw////Q1YAP8ZBHFYEIVG2Apna9xaXQ" +
  "qSv/XbQ4TuhndVJrnt9JroBsTXQxwmvHAEJHNDQAAAMwAQ8GYiBya5kLK6GcQUmuZCyundkITXMhZXW9kITXMhZXZaAOmuZCyu3ycdNcyFld3EQ6a5kL" +
  "K78x86a5kLK78x86a5kLK78x86a5kLK7U1+tVJN7LWQYKkm9lssQ6km9l/M51JN7MV8DqSb2ZqXHUk3s1WJUpJvZskapSTezZI1Skm9myRqlJN7PRGkq" +
  "NinTXMhZXMhZXMhZXNCQQTqa5kLK5kLK5kLK5r2KV1NcyFlcyFlcyFlc32fs6muZCyuZCyuZCyucmIKdTXMhZXMhZXMhZXOt2qb9rmQsrmQsrmQsrnlz" +
  "Mr9rmQsrmQsrmQsrn4ZDL9rmQsrmQsrmQsroOHCX7XMhZXMhZXMhZXRQJFv2uZCyuZCyuZCyue1mEYtykm9km9km9kO4ffuqSb2Sb2Sb2Q/zFx1STeyT" +
  "eyTeyIhFl+qSb2Sb2Sb2RJYKlfyTeyTeyTeyJ408X8k3sk3sk3sira+3vJN7JN7JN7Iuf0v3km9km9km9kZl3Z7yTeyTeyTeyOIsU95JvZJvZJvZ6Vgq" +
  "b63xA/fUxr05UdUpBp0p6q2pzJPPbIVPVHp+fXsWRJ+71iOCD6qIJ8vSiVX1bkux01mtY6azWsdNZrWOms1rHTWa1iHHkqYRFsXsw+WrcVs+3b5koWF2" +
  "6ymj1ppGYiqxbe+3lULIen4cS3Re0Do7BQ7xn3YaITyOuRd+wyuA7MjdNGNQRjZpQTH8yvY418c8BaMMH3mvFUoDjZoIAc6zXgxpohI9EESogBZFH//G" +
  "HlxY3////84uCBya5kLK6GcQUmuZCyundkITXMhZXW9kITXMhZXZaAOmuZCyu3ycdNcyFld3EQ6a5kLK78x86a5kLK78x86a5kLK78x86a5kLK84zRgA" +
  "AAH8//////t80jYp01zIWVzIWVzIWVzQkEE6muZCyuZCyuZCyua9ildTXMhZXMhZXMhZXN9n7OprmQsrmQsrmQsrnJiCnU1zIWVzIWVzIWVzrdqm/a5k" +
  "LK5kLK5kLK55czK/a5kLK5kLK5kLK5+GQy/a5kLK5kLK5kLK6Dhwl+1zIWVzIWVzIWV0UCRb9rmQsrmQsrmQsrzfQkc0NAAAANACCv5NZ1PqptUBpqXW" +
  "wXlMS+58Jf8nJaclI0Uc1m2K7x9bxo5mIBeu4T1rUXnru+9lSwbmVFpJfwibW/TzoVHX2vdZFjNSQSUG3rEu/c+yI7ffIkp/fIkp/fIkp/fIkp/e7wFz" +
  "PCZbGlf///TN/tKGIT7/gm3zBj6CGy+fJbvAzV2LozCmpSjOFbtfHg7XIKF/////////////////////////////AxcTmwSzQSzQO6QPyAO0QO0QOQgb" +
  "CneZ////////////////////////Rk9STQAAAMNESlZVSU5GTwAAAAoA8AFAGABkABYBSU5DTAAAAA9zaGFyZWRfYW5uby5pZmYAU2piegAAADKAjtMq" +
  "lFTi0QEClNsDerQrAlErQeeAT6CXGjJ7arr+3I2HqOzs/oVlmOwt579PXzX/YVRYVHoAAABT//9yiNfDEpf/ryr8bKduQ9L8xsfxH98tzj7Hatt6ztbG" +
  "AnKufUa7zz7+g3thQOBjI/nzTB5pxQTWXCIBjQlAQj81vCd2q0xEyCUo79OyDD3Go5c=";

/** Returns the book. What is in it stands above. */
export function readDjvu(): Uint8Array<ArrayBuffer> {
  return new Uint8Array(Buffer.from(BOOK, "base64"));
}
