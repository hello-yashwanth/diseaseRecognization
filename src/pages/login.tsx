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

export default function Login() {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const router = useRouter()

const handleLogin = async () => {
    const emailIssue = (() => {
        const value = username.trim()
        if (!value.includes("@")) return null
        const e = value.toLowerCase()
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

    if (!username || !password) {
        toast.error("Please fill in all fields", {
            position: "bottom-right"
        })
        return
    }

    if (emailIssue) {
        toast.error(emailIssue, { position: "bottom-right" })
        return
    }

    setLoading(true)

    try {
       const response = await axios.post("http://localhost:8080/api/login", {
  username,
  password
})

        localStorage.setItem(
            "user",
            JSON.stringify({
                userId: response.data.userId,
                username: response.data.username,
            })
        )

        toast.success("Login successful! 🎉", {
            position: "bottom-right"
        })

        router.push("/")
    } catch (error: any) {
        toast.error(
            error?.response?.data?.error || "Login failed",
            { position: "bottom-right" }
        )
    } finally {
        setLoading(false)
    }
}


    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleLogin()
        }
    }

    return (
    <>
        <Toaster />

        <div
            className="relative flex min-h-screen items-center justify-center"
            style={{
                backgroundImage:
                    "url('https://diseasepredictionsite.netlify.app/img/background.jpg')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
            }}
        >
            {/* Dark overlay */}
            <div className="absolute inset-0 bg-white/20"></div>

            {/* Login Card */}
            <Card className="relative w-full max-w-md bg-white/90 dark:bg-gray-900/90 backdrop-blur-lg shadow-2xl border border-gray-200 dark:border-gray-700">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold text-center">
                        Login
                    </CardTitle>
                    <CardDescription className="text-center">
                        Enter your credentials to access disease prediction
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
                            placeholder="Enter your username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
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
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onKeyDown={handleKeyPress}
                            disabled={loading}
                        />
                    </div>
                </CardContent>

                <CardFooter className="flex flex-col space-y-4">
                    <Button
                        className="w-full"
                        onClick={handleLogin}
                        disabled={loading}
                    >
                        {loading && (
                            <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
                        )}
                        Login
                    </Button>

                    <p className="text-sm text-center text-gray-600 dark:text-gray-400">
                        Don&apos;t have an account?{" "}
                        <Link
                            href="/signup"
                            className="text-blue-600 hover:underline dark:text-blue-400"
                        >
                            Sign up
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    </>
)
}