import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Icons } from "@/components/ui/icons"
import Link from "next/link"
import { useState } from "react"
import axios from "axios"
import { useRouter } from "next/router"
import { toast } from "sonner"
import { Toaster } from "@/components/ui/sonner"

export default function Signup() {
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    const handleSignup = async () => {
        const emailIssue = (() => {
            const e = email.trim().toLowerCase()
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return "Please enter a valid email address"
            const domain = e.split("@")[1] || ""
            const commonDomainFixes: Record<string, string> = {
                "gmil.com": "gmail.com",
                "gmai.com": "gmail.com",
                "gmal.com": "gmail.com",
                "gmaill.com": "gmail.com",
                "hotnail.com": "hotmail.com",
                "yaho.com": "yahoo.com",
            }
            if (commonDomainFixes[domain]) {
                return `Email domain looks wrong. Did you mean ${commonDomainFixes[domain]}?`
            }
            return null
        })()

        if (!username || !email || !password || !confirmPassword) {
            toast.error("Please fill in all fields", {
                position: "bottom-right"
            })
            return
        }

        if (emailIssue) {
            toast.error(emailIssue, { position: "bottom-right" })
            return
        }

        if (password !== confirmPassword) {
            toast.error("Passwords do not match", {
                position: "bottom-right"
            })
            return
        }

        if (password.length < 4) {
            toast.error("Password must be at least 4 characters", {
                position: "bottom-right"
            })
            return
        }

        setLoading(true)
        try {
            const response = await axios.post('http://localhost:8080/api/signup', {
                username,
                email: email.trim(),
                password
            })

            // Auto-login: Store user data in localStorage
            localStorage.setItem('user', JSON.stringify({
                userId: response.data.userId,
                username: response.data.username,
                email: response.data.email
            }))

            toast.success("Account created successfully! 🎉", {
                position: "bottom-right"
            })

            // Redirect to main page
            router.push('/')
        } catch (error: any) {
            toast.error(error.response?.data?.error || "Signup failed", {
                position: "bottom-right"
            })
            setLoading(false)
        }
    }

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSignup()
        }
    }

    return (
    <>
        <Toaster />

        <div
            className="relative flex min-h-screen items-center justify-center"
            style={{
                backgroundImage:
                    "url('https://storage.googleapis.com/kaggle-datasets-images/4532617/7752217/8ec763792d1f64eef311e5525b9f2e13/dataset-cover.png?t=2024-03-03-16-48-44')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
            }}
        >
            {/* Dark overlay */}
             <div className="absolute inset-0 bg-white/20"></div>

            {/* Signup Card */}
            <Card className="relative w-full max-w-md bg-white/90 dark:bg-gray-900/90 backdrop-blur-lg shadow-2xl border border-gray-200 dark:border-gray-700">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold text-center">
                        Sign Up
                    </CardTitle>
                    <CardDescription className="text-center">
                        Create an account to start predicting diseases
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium" htmlFor="username">
                            Username
                        </label>
                        <Input
                            id="username"
                            type="text"
                            placeholder="Choose a username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            onKeyDown={handleKeyPress}
                            disabled={loading}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium" htmlFor="email">
                            Email
                        </label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            onKeyDown={handleKeyPress}
                            disabled={loading}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium" htmlFor="password">
                            Password
                        </label>
                        <Input
                            id="password"
                            type="password"
                            placeholder="Choose a password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onKeyDown={handleKeyPress}
                            disabled={loading}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium" htmlFor="confirmPassword">
                            Confirm Password
                        </label>
                        <Input
                            id="confirmPassword"
                            type="password"
                            placeholder="Confirm your password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            onKeyDown={handleKeyPress}
                            disabled={loading}
                        />
                    </div>
                </CardContent>

                <CardFooter className="flex flex-col space-y-4">
                    <Button
                        className="w-full"
                        onClick={handleSignup}
                        disabled={loading}
                    >
                        {loading && (
                            <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Sign Up
                    </Button>

                    <p className="text-sm text-center text-gray-600 dark:text-gray-400">
                        Already have an account?{" "}
                        <Link
                            href="/login"
                            className="text-blue-600 hover:underline dark:text-blue-400"
                        >
                            Login
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    </>
)
}