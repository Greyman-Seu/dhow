"""D05 head ablation, runnable on CPU with PyTorch 2.x.

At ONE flow-matching step, x is [B, H, 4, D] in LA, RA, LH, RH order.
Each slot already contains local history, aligned Sys1 reference and context,
the noisy trajectory and flow time. H indexes horizon points, not control ticks.
Outputs are normalized FLOW velocities, never motor commands. The upstream
encoders, solver, hardware driver and real observations are outside this demo.
"""
import torch
from torch import nn

MODES = ("paired", "shared", "independent")


def force3_sharpadex(tactile):
    """SharpaDex v1.0 only, left then right, thumb to little, local newtons."""
    if tactile.size(-1) != 60:
        raise ValueError("Expected ten consecutive [Fx,Fy,Fz,Tx,Ty,Tz] blocks")
    return tactile.unflatten(-1, (2, 5, 6))[..., :3]


def mlp(n_in, width, n_out):
    return nn.Sequential(nn.Linear(n_in, width), nn.SiLU(), nn.Linear(width, n_out))


class Readout(nn.Module):
    """Two joint decoders, two side-shared decoders, or four untied decoders."""
    def __init__(self, mode, dim, width, hand_dim):
        super().__init__()
        self.mode = mode
        if mode == "paired":
            self.arm = mlp(2 * dim, width, 2 * 13)
            self.hand = mlp(2 * dim, width, 2 * hand_dim)
        elif mode == "shared":
            self.arm = mlp(dim, width, 13)
            self.hand = mlp(dim, width, hand_dim)
        elif mode == "independent":
            self.arm = nn.ModuleList([mlp(dim, width, 13) for _ in range(2)])
            self.hand = nn.ModuleList([mlp(dim, width, hand_dim) for _ in range(2)])
        else:
            raise ValueError(mode)

    def decode(self, head, x):
        if self.mode == "paired":
            return head(x.flatten(-2)).unflatten(-1, (2, -1))
        if self.mode == "shared":
            return head(x)  # nn.Linear acts only on the last dimension
        return torch.stack([head[s](x[..., s, :]) for s in range(2)], dim=-2)

    def forward(self, z):
        return self.decode(self.arm, z[:, :, :2]), self.decode(self.hand, z[:, :, 2:])


class D05Heads(nn.Module):
    def __init__(self, mode="shared", dim=128, width=128, hand_dim=22, mix=True):
        super().__init__()
        self.slot_id = nn.Parameter(0.02 * torch.randn(4, dim))
        # 5 * (3 force components + 1 validity bit) per hand at the latest tick.
        self.tip = nn.Linear(20, dim)
        self.exchange = nn.MultiheadAttention(dim, 4, batch_first=True) if mix else None
        self.heads = Readout(mode, dim, width, hand_dim)

    def forward(self, x, force, finger_valid, active):
        """force [B,2,5,3] calibrated and scaled, finger_valid [B,2,5],
        active [B,4] for available limbs. Both masks are boolean.
        A missing finger is different from a valid zero-force contact reading.
        """
        b, h, slots, d = x.shape
        if slots != 4 or active.shape != (b, 4) or not active.any(-1).all():
            raise ValueError("Require at least one active slot per sample")
        if force.shape != (b, 2, 5, 3) or finger_valid.shape != (b, 2, 5):
            raise ValueError("Bad fingertip shape")
        ok = finger_valid & torch.isfinite(force).all(-1)
        f = force.masked_fill(~ok[..., None], 0)
        feature = self.tip(torch.cat((f, ok[..., None].to(f.dtype)), -1).flatten(-2))
        z = torch.cat((x[:, :, :2], x[:, :, 2:] + feature[:, None]), dim=2)
        keep = active[:, None, :, None]
        z = (z + self.slot_id).masked_fill(~keep, 0)
        if self.exchange is not None:
            tokens = z.reshape(b * h, 4, d)
            pad = ~active.repeat_interleave(h, dim=0)
            msg = self.exchange(tokens, tokens, tokens, key_padding_mask=pad,
                                need_weights=False)[0]
            z = (z + msg.reshape_as(z)).masked_fill(~keep, 0)
        arm, hand = self.heads(z)
        # Also mask padded dimensions in the training loss and in the solver.
        return arm.masked_fill(~keep[:, :, :2], 0), hand.masked_fill(~keep[:, :, 2:], 0)


def params(module):
    return sum(p.numel() for p in module.parameters())


def check():
    torch.manual_seed(5)
    torch.set_num_threads(1)
    b, h, d, q = 2, 8, 128, 22  # example dimensions, not a hardware configuration
    x = torch.randn(b, h, 4, d)
    blocks = torch.arange(60.0).expand(b, -1)
    assert force3_sharpadex(blocks)[0, 1, 0].tolist() == [30., 31., 32.]
    force = torch.randn(b, 2, 5, 3)
    ok = torch.ones(b, 2, 5, dtype=torch.bool)
    ok[:, 0, 1] = False
    active = torch.tensor([[True, True, True, True], [True, False, True, False]])
    for mode in MODES:
        for mix in (True, False):
            model = D05Heads(mode, d, 128, q, mix)
            arm, hand = model(x, force, ok, active)
            assert arm.shape == (b, h, 2, 13) and hand.shape == (b, h, 2, q)
            assert not arm[1, :, 1].any() and not hand[1, :, 1].any()
            (arm.square().mean() + hand.square().mean()).backward()
            assert all(p.grad is not None and torch.isfinite(p.grad).all()
                       for p in model.parameters())
            with torch.no_grad():
                xx, ff = x.clone(), force.clone()
                xx[1, :, 1::2] = float("nan")  # unavailable right-side tokens
                ff[:, 0, 1] = 1e6              # invalid finger
                ff[1, 1] = float("nan")        # unavailable right hand
                aa, hh = model(xx, ff, ok, active)
                torch.testing.assert_close(aa, arm)
                torch.testing.assert_close(hh, hand)
                if not mix and mode == "shared":
                    ff = force.clone()
                    ff[0, 1] += 2
                    aa, hh = model(x, ff, ok, active)
                    torch.testing.assert_close(aa, arm)
                    torch.testing.assert_close(hh[:, :, 0], hand[:, :, 0])
                    assert not torch.allclose(hh[0, :, 1], hand[0, :, 1])
            print(f"{mode:11s} mix={str(mix):5s} heads={params(model.heads):6d} "
                  f"total={params(model):6d} OK")
    print("arm flow", tuple(arm.shape), "hand residual flow", tuple(hand.shape))


if __name__ == "__main__":
    check()
