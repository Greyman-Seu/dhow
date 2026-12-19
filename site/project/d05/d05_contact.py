"""D05 data plumbing. PyTorch CPU self-test, no robot connection."""
import torch


def sharpa_v1(state, action, tactile):
    """SharpaDex v1.0. Preserve all leading batch/time axes."""
    if state.shape != action.shape or state.size(-1) != 65:
        raise ValueError("Check joint layout")
    if tactile.shape != (*state.shape[:-1], 60):
        raise ValueError("Check observation.tactile")
    def hands(t):
        return torch.stack((t[..., 7:29], t[..., 36:58]), dim=-2)
    f6 = tactile.unflatten(-1, (2, 5, 6))
    return hands(state), hands(action), f6[..., :3], f6[..., 3:]


def residual_target(q_now, future_commands, reference=None):
    """Commands [B,H,2,d], q_now [B,2,d]. Use only plans ready at decision time.
    Interpolate the reference to the same absolute timestamps before calling.
    This is the unnormalized clean target. Mask invalid horizons in the loss.
    """
    if future_commands.ndim != 4 or q_now.shape != future_commands[:, 0].shape:
        raise ValueError("Inconsistent time/side dimensions")
    if reference is None:
        reference = q_now.unsqueeze(1).expand_as(future_commands)
    if reference.shape != future_commands.shape:
        raise ValueError("Align the reference first")
    return future_commands - reference


FEEDBACK = {
    "Baseline": (False, False),
    "F": (True, False),
    "T": (False, True),
    "FT": (True, True),
}


def mask_feedback(group, wrist, fingertips, wrist_valid, fingertip_valid):
    """Mask BOTH sides before any history encoder or feature extraction.

    Wrist readings [...,2,6] and fingertip readings [...,2,5,3] may have
    different history lengths. Boolean validity omits the final feature axis.
    Return both masked readings followed by their validity masks.
    Use measured wrist data only. For missing sensors pass false validity.
    Also disable all derived inputs from masked sensors, and exclude wrist
    targets from flow inputs and supervision across all four conditions.
    """
    if group not in FEEDBACK:
        raise ValueError(f"Expected one of {tuple(FEEDBACK)}, got {group!r}")
    if wrist.shape[-2:] != (2, 6) or fingertips.shape[-3:] != (2, 5, 3):
        raise ValueError("Expected bilateral wrist and five-finger vectors")

    def select(x, valid, enabled):
        if valid.dtype != torch.bool or valid.shape != x.shape[:-1]:
            raise ValueError("Expected boolean validity per sensor reading")
        keep = valid & torch.isfinite(x).all(-1) if enabled else torch.zeros_like(valid)
        return x.masked_fill(~keep[..., None], 0), keep

    use_f, use_t = FEEDBACK[group]
    w, w_ok = select(wrist, wrist_valid, use_f)
    t, t_ok = select(fingertips, fingertip_valid, use_t)
    return w, t, w_ok, t_ok


def check():
    s = torch.arange(65.).expand(2, 65)
    q, u, f, m = sharpa_v1(s, s+1, torch.arange(60.).expand(2, 60))
    assert q.shape == (2, 2, 22) and q[0, :, 0].tolist() == [7., 36.]
    assert f[0, 1, 0, 0] == 30 and m[0, 0, 0, 0] == 3
    y = u[:, None].expand(2, 6, 2, 22)
    torch.testing.assert_close(residual_target(q, y), torch.ones_like(y))
    assert not residual_target(q, y, y.clone()).any()
    w = torch.ones(2, 4, 2, 6)
    tips = torch.ones(2, 6, 2, 5, 3)
    w_ok = torch.ones(w.shape[:-1], dtype=torch.bool)
    t_ok = torch.ones(tips.shape[:-1], dtype=torch.bool)
    w[0, 0, 1, 1] = float("nan")
    t_ok[0, 0, 0, 2] = False
    tips[1, 0, 0, 1] = 0  # valid no-contact reading
    for group in ("Baseline", "F", "T", "FT"):
        a, b, aw, bt = mask_feedback(group, w, tips, w_ok, t_ok)
        assert bool(aw.any()) == (group in ("F", "FT"))
        assert bool(bt.any()) == (group in ("T", "FT"))
        assert not aw[0, 0, 1] and not bt[0, 0, 0, 2]
        assert not a[~aw].any() and not b[~bt].any()
        torch.testing.assert_close(a[aw], w[aw])
        torch.testing.assert_close(b[bt], tips[bt])
        if group in ("T", "FT"):
            assert bt[1, 0, 0, 1] and not b[1, 0, 0, 1].any()
        print(group, "OK")
    print("SharpaDex slices, residual targets and feedback masks OK")


if __name__ == "__main__":
    check()
