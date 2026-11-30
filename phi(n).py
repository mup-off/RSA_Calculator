import math


def is_prime(num):
    """Checks if a number is prime."""
    if num < 2:
        return False
    for i in range(2, int(math.isqrt(num)) + 1):
        if num % i == 0:
            return False
    return True

def factorize_semiprime(n):
    """Finds two distinct prime factors p and q of n."""
    for i in range(2, int(math.isqrt(n)) + 1):
        if n % i == 0:
            p, q = i, n // i
            if p != q and is_prime(p) and is_prime(q):
                return p, q
    raise ValueError(f"{n} must be the product of two distinct prime numbers.")

try:
    # 1. Get user input for modulus n
    n = int(input("Enter the modulus n (product of two distinct primes, e.g., 437): "))
    p, q = factorize_semiprime(n)

    # 2. Calculate Euler's Totient φ(n)
    phi = (p - 1) * (q - 1)

    print(f"\nPrime factors: p = {p}, q = {q}")
    print(f"φ({n}) = ({p} - 1) * ({q} - 1) = {phi}\n")

    # 3. Automatically select a valid public exponent 'e'
    e = 3
    while math.gcd(e, phi) != 1:
        e += 2

    # 4. Calculate private exponent 'd'
    d = pow(e, -1, phi)

    print(f"Public Key (e, n):  ({e}, {n})")
    print(f"Private Key (d, n): ({d}, {n})\n")

    # 5. Get user input for the message to encrypt
    message = int(input(f"Enter a numeric message to encrypt (must be between 0 and {n - 1}): "))
    
    if not (0 <= message < n):
        raise ValueError(f"Message must be smaller than {n}.")

    ciphertext = pow(message, e, n)
    decrypted_message = pow(ciphertext, d, n)

    print(f"\nOriginal Message:  {message}")
    print(f"Encrypted Message: {ciphertext}")
    print(f"Decrypted Message: {decrypted_message}")

except ValueError as err:
    print(f"\nError: {err}")
