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


def wrist_proxy(force, rotation, offset, valid, moment=None):
    """Sum contact wrenches on ONE hand. Batch dimensions may include side.

    force:   [...,5,3] external force ON hand, local N
    rotation:[...,5,3,3] measurement frame -> wrist sensor frame
    offset:  [...,5,3] wrist origin to measurement origin in wrist axes, m
    valid:   [...,5] boolean measurement validity, NOT contact status
    moment:  [...,5,3] local couple at measurement origin, N m, optional
    Returns a [...,6] contact-only proxy and a full-coverage flag.
    A missing sensor invalidates the aggregate. Valid zero is not missing.
    Check sign and compensate the measured wrist trace separately.
    """
    if force.shape[-2:] != (5, 3) or offset.shape != force.shape:
        raise ValueError("Expect five fingertip vectors per hand")
    if rotation.shape != (*force.shape, 3) or valid.shape != force.shape[:-1]:
        raise ValueError("Inconsistent transforms or masks")
    def rotate(x):
        return (rotation @ x.unsqueeze(-1)).squeeze(-1)
    f = rotate(force)
    tau = torch.linalg.cross(offset, f, dim=-1)
    if moment is not None:
        if moment.shape != force.shape:
            raise ValueError("Inconsistent moment layout")
        tau = tau + rotate(moment)
    terms = torch.cat((f, tau), -1)
    complete = (valid & torch.isfinite(terms).all(-1)).all(-1)
    return terms.sum(-2).masked_fill(~complete[..., None], 0), complete


def check():
    s = torch.arange(65.).expand(2, 65)
    q, u, f, m = sharpa_v1(s, s+1, torch.arange(60.).expand(2, 60))
    assert q.shape == (2, 2, 22) and q[0, :, 0].tolist() == [7., 36.]
    assert f[0, 1, 0, 0] == 30 and m[0, 0, 0, 0] == 3
    y = u[:, None].expand(2, 6, 2, 22)
    torch.testing.assert_close(residual_target(q, y), torch.ones_like(y))
    assert not residual_target(q, y, y.clone()).any()
    f = torch.zeros(2, 5, 3)
    r = torch.zeros_like(f)
    R = torch.eye(3).expand(2, 5, 3, 3).clone()
    ok = torch.ones(2, 5, dtype=torch.bool)
    # Opposing collinear forces create internal compression with zero net wrench.
    f[0, 0, 0], f[0, 1, 0] = 3., -3.
    r[0, 0, 0], r[0, 1, 0] = .02, -.02
    # +2 N along local x becomes +2 N along wrist y with a 5 cm lever.
    R[1, 0] = torch.tensor([[0.,-1.,0.],[1.,0.,0.],[0.,0.,1.]])
    f[1, 0, 0], r[1, 0, 0] = 2., .05
    w, complete = wrist_proxy(f, R, r, ok)
    assert complete.all() and not w[0].any()
    torch.testing.assert_close(w[1], torch.tensor([0.,2.,0.,0.,0.,.1]))
    m = torch.zeros_like(f)
    m[1, 0, 0] = .015
    w6, _ = wrist_proxy(f, R, r, ok, m)
    torch.testing.assert_close(w6[1, 4], torch.tensor(.015))
    ok[1, 1] = False
    w, complete = wrist_proxy(f, R, r, ok)
    assert not complete[1] and not w[1].any()
    print("SharpaDex slicing, residual targets and contact wrench tests OK")


if __name__ == "__main__":
    check()
