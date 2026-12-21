<?php
// Server-side validation rules. Each function returns an error message, or '' when the value is fine.
// The same rules are checked in the browser (js/common.js), but the server never trusts the browser.
declare(strict_types=1);

function validate_name(string $name): string
{
    if ($name === '') {
        return 'Enter your name.';
    }
    // 2 to 60 characters: starts with a letter, then letters, spaces, dots, apostrophes or hyphens
    if (!preg_match('/^[\p{L}][\p{L} .\'\-]{1,59}$/u', $name)) {
        return 'Use 2 to 60 letters. Spaces, dots, apostrophes and hyphens are allowed.';
    }
    return '';
}

function validate_email(string $email): string
{
    if ($email === '') {
        return 'Enter your email address.';
    }
    // text, @, text, a dot, at least two letters
    if (strlen($email) > 120 || !preg_match('/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/', $email)) {
        return 'Enter a valid email address, for example name@example.com.';
    }
    return '';
}

function validate_password(string $password): string
{
    if ($password === '') {
        return 'Enter a password.';
    }
    // 8 to 64 characters with at least one letter and at least one digit
    if (!preg_match('/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/', $password)) {
        return 'Use 8 to 64 characters with at least one letter and one number.';
    }
    return '';
}
