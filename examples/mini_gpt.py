import math
from copy import deepcopy
import torch
from torch import nn
import torch.nn.functional as F

torch.manual_seed(7)
torch.set_num_threads(1)
alphabet = "abc:?"
V, T, D, H = len(alphabet), 8, 24, 3

def encode(s):
    return torch.tensor([alphabet.index(c) for c in s])

def decode(ids):
    return "".join(alphabet[i] for i in ids.tolist())

assert decode(encode("ab:c?")) == "ab:c?"
print("uniform loss", math.log(V))

def windows(s):
    rows = encode(s).unfold(0, T + 1, 1)
    return rows[:, :-1], rows[:, 1:]

x, y = windows("abc" * 12)
vx, vy = windows("bcabcabcabca")
assert x.shape == (28, 8)
assert torch.equal(x[:, 1:], y[:, :-1])
print(decode(x[0]), decode(y[0]))

class Attention(nn.Module):
    def __init__(self):
        super().__init__()
        self.qkv = nn.Linear(D, 3 * D)
        self.out = nn.Linear(D, D)
        self.register_buffer("future", torch.ones(T, T, dtype=torch.bool).triu(1))

    def forward(self, z):
        b, t, d = z.shape
        def split(a):
            return a.reshape(b, t, H, d // H).transpose(1, 2)
        q, k, v = map(split, self.qkv(z).chunk(3, dim=-1))
        scores = q @ k.transpose(-2, -1) / math.sqrt(d // H)
        scores = scores.masked_fill(self.future[:t, :t], -torch.inf)
        weights = scores.softmax(dim=-1)
        joined = (weights @ v).transpose(1, 2).reshape(b, t, d)
        return self.out(joined)

class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.a = nn.Sequential(nn.LayerNorm(D), Attention())
        self.m = nn.Sequential(nn.LayerNorm(D), nn.Linear(D, 4*D),
                               nn.GELU(), nn.Linear(4*D, D))

    def forward(self, z):
        z = z + self.a(z)
        return z + self.m(z)

class GPT(nn.Module):
    def __init__(self):
        super().__init__()
        self.token = nn.Embedding(V, D)
        self.pos = nn.Embedding(T, D)
        self.body = nn.Sequential(Block(), Block(), nn.LayerNorm(D))
        self.head = nn.Linear(D, V)

    def hidden(self, ids):
        positions = torch.arange(ids.size(1), device=ids.device)
        return self.body(self.token(ids) + self.pos(positions))

    def forward(self, ids):
        return self.head(self.hidden(ids))

model = GPT()
assert model(x).shape == (28, T, V)
changed = x.clone()
changed[:, 4:] = 4
torch.testing.assert_close(model(x)[:, :4], model(changed)[:, :4])

def loss(net, inputs, targets):
    return F.cross_entropy(net(inputs).flatten(0, 1), targets.reshape(-1))

def fit(net, inputs, targets, steps):
    opt = torch.optim.AdamW(net.parameters(), lr=0.005)
    net.train()
    for _ in range(steps):
        opt.zero_grad()
        err = loss(net, inputs, targets)
        err.backward()
        torch.nn.utils.clip_grad_norm_(net.parameters(), 1.)
        opt.step()
    net.eval()

@torch.no_grad()
def generate(net, prompt, count):
    ids = encode(prompt)[None]
    for _ in range(count):
        nxt = net(ids[:, -T:])[:, -1].argmax(-1, keepdim=True)
        ids = torch.cat((ids, nxt), dim=1)
    return decode(ids[0])

before = loss(model, vx, vy).item()
fit(model, x, y, 80)
after = loss(model, vx, vy).item()
assert after < before
print("validation", before, after, generate(model, "ab", 9))

@torch.no_grad()
def sample(net, prompt, k=3, temp=0.7):
    assert 1 <= k <= V and temp > 0
    values, ids = net(encode(prompt[-T:])[None])[0, -1].topk(k)
    pick = torch.multinomial((values / temp).softmax(0), 1)
    return decode(ids[pick])

with torch.random.fork_rng():
    torch.manual_seed(19)
    print("sample", sample(model, "ab"))
    assert "ab" + sample(model, "ab", 1) == generate(model, "ab", 1)

def features(words):
    ids = torch.stack([encode(w) for w in words])
    with torch.no_grad():
        return model.hidden(ids)[:, -1]

probe = nn.Linear(D, 2)
opt = torch.optim.Adam(probe.parameters(), lr=0.03)
train = features(["aaa", "bba", "cca", "aab", "bbb", "ccb"])
labels = torch.tensor([0, 0, 0, 1, 1, 1])
for _ in range(60):
    opt.zero_grad()
    F.cross_entropy(probe(train), labels).backward()
    opt.step()
pred = probe(features(["aba", "bab", "bca", "acb"])).argmax(-1)
print("probe correct", (pred == torch.tensor([0,1,0,1])).sum().item(), "/4")

adapted = deepcopy(model)
pairs = ["?a:a", "?b:b", "?c:c", "aa:a", "ab:b", "ac:c"]
rows = torch.stack([encode(s) for s in pairs])
targets = rows[:, 1:].clone()
targets[:, :-1] = -100
assert targets[0].tolist() == [-100, -100, 0]
fit(adapted, rows[:, :-1], targets, 120)
for c in "abc":
    prompt = "b" + c + ":"
    print(prompt, generate(adapted, prompt, 1)[-1], "expected", c)
print("cycle after tuning", loss(adapted, vx, vy).item())

from io import BytesIO

buf = BytesIO()
torch.save(model.state_dict(), buf)
buf.seek(0)
restored = GPT()
restored.load_state_dict(torch.load(buf, weights_only=True))
restored.eval()
torch.testing.assert_close(model(vx), restored(vx))
assert generate(model, "ab", 16) == generate(restored, "ab", 16)
tiny = GPT()
fit(tiny, x[:1], y[:1], 80)
assert loss(tiny, x[:1], y[:1]).item() < 0.1
print("round trip and tiny batch passed")
