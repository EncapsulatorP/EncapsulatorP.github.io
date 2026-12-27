"""Recompute the five-site experiments. Requires NumPy and SciPy.
Run: python3 check_dark.py
Outputs in the script directory: spectrum.csv, controls.csv, summary.txt.
"""
import csv
from pathlib import Path
import numpy as np
import scipy
from scipy.linalg import expm

OUT = Path(__file__).resolve().parent
SEED = 20261227
N = 256
TIME = 30.0
GAPS = np.array([728., 3390., 314., 76.])
LOSS = np.diag([0., 1., 0., 1., 0.])
ID = np.eye(5)
rng = np.random.default_rng(SEED)
Z = rng.normal(size=(5,N)) + 1j*rng.normal(size=(5,N))
Z /= np.linalg.norm(Z, axis=0)


def rate(sigma, gamma):
    # Slowest asymptotic amplitude decay exponent among nonzero modes.
    b = gamma/4
    if b <= sigma:
        return b
    return sigma**2/(b+np.sqrt(b*b-sigma*sigma))


def power(vec):
    return float(np.vdot(vec, vec).real)


def check(model, J, spectra, controls, report):
    H = np.diag(J,1) + np.diag(J,-1)
    d = np.array([1.,0.,-J[0]/J[1],0.,J[0]*J[2]/(J[1]*J[3])])
    d /= np.linalg.norm(d)
    P = np.outer(d,d)
    odd = np.array([0,2,4]); even = np.array([1,3])
    B = H[np.ix_(odd,even)]
    sigma = np.linalg.svd(B,compute_uv=False)[-1]
    critical = 4*sigma
    assert np.linalg.norm(H@d)<1e-14 and np.linalg.norm(LOSS@d)==0
    assert abs(np.linalg.eigvalsh(H)[-2]-sigma)<1e-14
    e1, e2 = ID[0], ID[1]
    target = P@e1
    def fmt(v):
        return ', '.join(f'{x:.12g}' for x in v)
    report.extend(['',model,f'couplings = [{fmt(J)}]',f'dark state = [{fmt(d)}]',
                   f'conditional site probabilities = [{fmt(d*d)}]',
                   f'sigma_min = {sigma:.13g}',f'gamma_critical = {critical:.13g}',
                   f'e1 limiting total power = {power(target):.13g}'])
    worst_gap_error = 0.
    for r in [0.,.25,.5,.75,.95,.99,1.,1.01,1.25,1.5,2.,4.,8.]:
        gamma = r*critical
        A = -1j*H - .5*gamma*LOSS
        assert max(np.linalg.norm(P@A),np.linalg.norm(A@P))<1e-14
        roots = np.linalg.eigvals(A)
        zero = np.argmin(abs(roots))
        assert abs(roots[zero])<1e-13
        numerical = -np.max(np.delete(roots,zero).real)
        expected = rate(sigma, gamma)
        error = abs(numerical-expected)
        # The double eigenvalue at critical loss is ill-conditioned.
        assert error < (1e-7 if r==1 else 1e-12), (model,r,error)
        worst_gap_error = max(worst_gap_error,error)
        assert expected<=sigma and (expected==sigma)==(r==1)
        y = expm(10*A)@e1
        spectra.writerow([model,r,gamma,expected,numerical,error,
                          np.linalg.norm(y-target),power(y),power(P@y)/power(y)])
    A = -1j*H - .5*critical*LOSS
    for t in [0., 1., 5., 10., 20., TIME]:
        M = expm(t*A)
        assert np.linalg.norm(P@M-P)<1e-12
        assert np.linalg.norm(M,2)<1+1e-12
        y = M@e1
        y2 = M@e2
        errors = np.linalg.norm(M@Z-P@Z,axis=0)
        assert np.max(np.linalg.norm(M@Z,axis=0))<1+1e-12
        U = expm(-1j*t*H)
        W = expm(t*(-1j*H-.5*critical*ID))
        assert np.linalg.norm(U.conj().T@U-ID)<1e-12
        # Compare after removal of the known scalar attenuation.
        assert np.linalg.norm(W*np.exp(t*critical/2)-U)<1e-10
        assert abs(power(P@U@e1)-power(target))<1e-12
        assert abs(power(P@W@e1)/power(W@e1)-power(target))<1e-12
        controls.writerow([model,t,np.linalg.norm(y-target),power(y),
                           power(P@y)/power(y),np.linalg.norm(y2),
                           np.max(errors),np.linalg.norm(M-P,2),power(U@e1),
                           power(P@U@e1),power(W@e1),power(P@W@e1)/power(W@e1)])
    assert np.max(errors)<1e-8 and np.linalg.norm(M-P,2)<1e-8
    assert np.linalg.norm(y2)<1e-8
    assert abs(power(y)-power(target))<1e-12
    assert np.linalg.norm(M@d-d)<1e-12
    report.extend([f'max absolute gap discrepancy = {worst_gap_error:.5g}',
                   f't = {TIME:g}, e1 projection error = {np.linalg.norm(y-target):.6g}',
                   f't = {TIME:g}, orthogonal e2 norm = {np.linalg.norm(y2):.6g}',
                   f't = {TIME:g}, maximum error across {N} seeded inputs = {np.max(errors):.6g}',
                   f't = {TIME:g}, operator norm ||exp(tA)-P|| = {np.linalg.norm(M-P,2):.6g}',
                   f't = {TIME:g}, uniform-loss power = {power(W@e1):.6g}'])


def main():
    report = [f'NumPy {np.__version__}, SciPy {scipy.__version__}, seed {SEED}.',
              'Site labels are 1 through 5. Sign convention A = -iH - Gamma/2.',
              'All times and couplings are dimensionless. Each random complex input has unit norm.',
              'Projection errors are Euclidean norms of unnormalized amplitude differences.',
              'No loss preserves total power. Uniform loss leaves the conditional dark fraction constant.',
              'The maximum gap refers to the asymptotic exponent. Critical decay includes a linear prefactor.']
    with (OUT/'spectrum.csv').open('w',newline='') as fs, (OUT/'controls.csv').open('w',newline='') as fc:
        spectra = csv.writer(fs,lineterminator='\n')
        controls = csv.writer(fc,lineterminator='\n')
        spectra.writerow('model gamma_ratio gamma amplitude_gap numerical_gap abs_discrepancy e1_projection_error_t10 e1_power_t10 e1_dark_fraction_t10'.split())
        controls.writerow('model time e1_projection_error e1_power e1_dark_fraction e2_norm max_random_projection_error operator_error no_loss_power no_loss_dark_fraction uniform_loss_power uniform_loss_dark_fraction'.split())
        check('gap-weighted',np.sqrt(np.exp(np.mean(np.log(GAPS)))/GAPS),spectra,controls,report)
        check('unit',np.ones(4),spectra,controls,report)
    result = '\n'.join(report+['','PASS. All numerical checks matched the expected identities.'])+'\n'
    (OUT/'summary.txt').write_text(result,encoding='utf-8')
    print(result,end='')

if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Keep Python assertions enabled.')
    main()
