import { useState } from 'react';

// ---- RSA math (BigInt, so large powers stay exact) ----
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const modPow = (b, e, m) => {
  let r = 1n;
  for (b %= m; e > 0n; e >>= 1n, b = (b * b) % m) if (e & 1n) r = (r * b) % m;
  return r;
};
const modInverse = (e, m) => {
  let [r0, r1, t0, t1] = [m, e, 0n, 1n];
  while (r1) { const q = r0 / r1; [r0, r1, t0, t1] = [r1, r0 - q * r1, t1, t0 - q * t1]; }
  return ((t0 % m) + m) % m;
};
const toBig = (s, name) => {
  if (!/^\d+$/.test(s.trim())) throw new Error(`Enter a whole number for ${name}.`);
  return BigInt(s.trim());
};

// Prime factorization as [[prime, power], ...]
function factorize(n) {
  const f = [];
  for (let p = 2n; p * p <= n; p++) {
    let k = 0n;
    while (n % p === 0n) { n /= p; k++; }
    if (k) f.push([p, k]);
  }
  if (n > 1n) f.push([n, 1n]);
  return f;
}

function makeKeys(text) {
  const n = toBig(text, 'n');
  if (n < 1n) throw new Error('n must be 1 or more.');
  const factors = factorize(n);
  // Euler's totient: φ(n) = Π p^(k-1) · (p - 1)
  const phi = factors.reduce((acc, [p, k]) => acc * p ** (k - 1n) * (p - 1n), 1n);
  const result = { n, factors, phi };

  if (factors.some(([, k]) => k > 1n)) {
    result.noKeys = 'a prime appears more than once in n, so decrypting would not always give the message back. RSA needs distinct primes.';
  } else if (phi < 2n) {
    result.noKeys = 'φ(n) is too small to choose a usable e.';
  } else {
    let e = 3n;
    while (gcd(e, phi) !== 1n) e += 2n;
    Object.assign(result, { e, d: modInverse(e, phi) });
    if (factors.length === 1) result.warning = 'n is prime, so the keys work but anyone can compute d (φ(n) = n − 1).';
  }
  return result;
}

const sup = (k) => (k > 1n ? <sup>{String(k)}</sup> : null);

// ---- UI ----
function Crypt({ title, label, keyName, exp, n }) {
  const [text, setText] = useState('');
  let out = '';
  try {
    if (text) {
      const x = toBig(text, label);
      if (x >= n) throw new Error(`${label} must be smaller than ${n}.`);
      out = `${x}^${exp} mod ${n} = ${modPow(x, exp, n)}`;
    }
  } catch (e) { out = 'Error: ' + e.message; }
  return (
    <section>
      <h2>{title} <small>using {keyName}</small></h2>
      <input type="number" placeholder={`${label} (0 to ${n - 1n})`} value={text} onChange={(e) => setText(e.target.value)} />
      {out && <p className={out.startsWith('Error') ? 'err' : ''}>{out}</p>}
    </section>
  );
}

export default function App() {
  const [text, setText] = useState('');
  const [keys, setKeys] = useState(null);
  const [error, setError] = useState('');

  const calculate = (ev) => {
    ev.preventDefault();
    try { setKeys(makeKeys(text)); setError(''); }
    catch (e) { setKeys(null); setError(e.message); }
  };

  return (
    <main>
      <h1>RSA calculator</h1>
      <form onSubmit={calculate}>
        <label htmlFor="n">Number n (RSA keys need n to be a product of distinct primes)</label>
        <div className="row">
          <input id="n" type="number" placeholder="e.g. 20, 437, 3233" value={text} onChange={(e) => setText(e.target.value)} />
          <button>Calculate</button>
        </div>
      </form>
      {error && <p className="err">Error: {error}</p>}

      {keys && (
        <>
          <section>
            <p>
              {String(keys.n)} = {keys.n === 1n ? '1' : keys.factors.map(([p, k], i) => (
                <span key={i}>{i > 0 && ' × '}{String(p)}{sup(k)}</span>
              ))}
            </p>
            <p>
              φ({String(keys.n)}) = {keys.n === 1n ? '1' : keys.factors.map(([p, k], i) => (
                <span key={i}>{i > 0 && ' × '}({k > 1n ? <>{String(p)}{sup(k)} − {String(p)}{sup(k - 1n)}</> : <>{String(p)} − 1</>})</span>
              ))} = <b>{String(keys.phi)}</b>
            </p>
            {keys.noKeys ? <p className="err">No RSA keys: {keys.noKeys}</p> : <>
              <p>Public key (e, n) = <b>({String(keys.e)}, {String(keys.n)})</b></p>
              <p>Private key (d, n) = <b>({String(keys.d)}, {String(keys.n)})</b></p>
              {keys.warning && <p className="warn">Note: {keys.warning}</p>}
            </>}
          </section>
          {!keys.noKeys && <>
            <Crypt key={'e' + keys.n} title="Encrypt" label="Message" keyName="public key e" exp={keys.e} n={keys.n} />
            <Crypt key={'d' + keys.n} title="Decrypt" label="Ciphertext" keyName="private key d" exp={keys.d} n={keys.n} />
          </>}
        </>
      )}
    </main>
  );
}
