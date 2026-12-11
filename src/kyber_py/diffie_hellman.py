from math import sqrt
from secrets import choice, token_hex

def is_prime(n):
    if n <= 1: return False
    for i in range(2, int(sqrt(n)) + 1):
        if n % i == 0:
            return False
    return True

def generate_prime():
    primes = [i for i in range(10,100) if is_prime(i)]
    return choice(primes)

def generate_dh():
    p = generate_prime()
    g = int(token_hex(1), 16)

    a = int(token_hex(1), 16)
    b = int(token_hex(1), 16)

    A = pow(g, a, p)
    B = pow(g, b, p)

    key_a = pow(B, a, p)
    key_b = pow(A, b, p)

    return {
        "p": p, "g": g,
        "a": a, "b": b,
        "A": A, "B": B,
        "key_a": key_a,
        "key_b": key_b
    }