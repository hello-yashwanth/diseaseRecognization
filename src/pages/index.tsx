import { Button } from "@/components/ui/button"
import { CardTitle, CardHeader, CardContent, Card, CardFooter } from "@/components/ui/card"
import axios from "axios"
import { useEffect, useState } from "react"
import { MultiSelect } from "react-multi-select-component"
import { Toaster } from "@/components/ui/sonner"
import { toast } from "sonner"
import { Icons } from "@/components/ui/icons"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/router"

interface Symptom {
  label: string
  value: string
}

interface PredictionItem {
  result: string
  symptoms: Symptom[]
  time: string
}

export default function Component() {
  const router = useRouter()

  const [user, setUser] = useState<{ userId: string; username: string } | null>(null)
  const [selected, setSelected] = useState<Symptom[]>([])
  const [prevgen, setPrevgen] = useState<PredictionItem[]>([])
  const [result, setResult] = useState("")
  const [loading, setLoading] = useState(false)
  const [recommendedTests, setRecommendedTests] = useState<string[]>([])
  const [lastPredictionSymptoms, setLastPredictionSymptoms] = useState<Symptom[]>([])
  const [receiptId, setReceiptId] = useState("")
  const [currentTime, setCurrentTime] = useState("")

  const options: Symptom[] = [
    { label: "itching", value: "itching" },
    { label: "skin_rash", value: "skin_rash" },
    { label: "nodal_skin_eruptions", value: "nodal_skin_eruptions" },
    { label: "continuous_sneezing", value: "continuous_sneezing" },
    { label: "shivering", value: "shivering" },
    { label: "chills", value: "chills" },
    { label: "joint_pain", value: "joint_pain" },
    { label: "stomach_pain", value: "stomach_pain" },
    { label: "acidity", value: "acidity" },
    { label: "vomiting", value: "vomiting" },
    { label: "fatigue", value: "fatigue" },
    { label: "cough", value: "cough" },
    { label: "high_fever", value: "high_fever" }
  ]

  useEffect(() => {
    setReceiptId(Math.random().toString(36).substring(2, 9).toUpperCase())
    setCurrentTime(new Date().toLocaleString())
  }, [])

  useEffect(() => {
    const userString = localStorage.getItem("user")
    if (!userString) {
      router.push("/login")
      return
    }
    setUser(JSON.parse(userString))
  }, [])

  const handleLogout = () => {
    localStorage.removeItem("user")
    router.push("/login")
    toast.success("Logged out successfully")
  }

  const handleDownloadReceipt = () => {
    if (!result) return

    const receiptContent = `
MEDICAL RECEIPT
============================

Receipt ID: ${receiptId}
Date: ${currentTime}
Patient: ${user?.username}

Symptoms:
${lastPredictionSymptoms.map((s) => `• ${s.label.replace(/_/g, " ")}`).join("\n")}

Diagnosis:
${result}

Recommended Tests:
${recommendedTests.map((t) => `• ${t}`).join("\n")}
`

    const blob = new Blob([receiptContent], { type: "text/plain" })
    const url = URL.createObjectURL(blob)

    const a = document.createElement("a")
    a.href = url
    a.download = `receipt-${receiptId}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    URL.revokeObjectURL(url)

    toast.success("Receipt downloaded successfully")
  }

  const handleSubmit = async () => {
    if (!user) {
      toast.error("Please login first")
      return
    }

    setLoading(true)

    try {
      const response = await axios.post("http://localhost:8080/predict", {
        options: selected.map((s) => s.value),
      })

      const disease = response.data.disease
      const tests = response.data.tests

      setResult(disease)
      setRecommendedTests(tests)
      setLastPredictionSymptoms(selected)

      const newItem: PredictionItem = {
        result: disease,
        symptoms: selected,
        time: new Date().toLocaleString(),
      }

      setPrevgen([newItem, ...prevgen])
      setSelected([])

      toast.success("Prediction Successful 🎉")
    } catch (error) {
      toast.error("Prediction failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Toaster />

      <div className="min-h-screen bg-black text-white pt-20 px-6">

        {/* HEADER */}
        <div className="flex justify-between items-center max-w-3xl mx-auto mb-10">
          <h1 className="text-4xl font-bold">
            Disease Recognition System
          </h1>

          <Button
            onClick={handleLogout}
            className="bg-gradient-to-r from-pink-500 to-red-500 hover:scale-105 transition"
          >
            Logout
          </Button>
        </div>

        {/* SELECT + BUTTON */}
        <div className="max-w-md mx-auto space-y-6">
       <MultiSelect
  options={options}
  value={selected}
  onChange={setSelected}
  labelledBy="Select Symptoms"
  hasSelectAll={false}
  className="text-black"
  overrideStrings={{
    selectSomeItems: "Select Symptoms",
    search: "Search",
  }}
/>

          <Button
            disabled={loading || selected.length === 0}
            onClick={handleSubmit}
            className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:scale-105 transition"
          >
            {loading && <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />}
            Predict Disease
          </Button>
        </div>

        {/* RESULT SECTION */}
        {result && (
          <div className="max-w-2xl mx-auto mt-16 space-y-8">

            {/* RECEIPT */}
            <Card className="bg-gray-900 border border-gray-700 text-white shadow-xl">
              <CardHeader>
                <CardTitle>Medical Receipt</CardTitle>
                <p>ID: {receiptId}</p>
                <p>{currentTime}</p>
                <p>Patient: {user?.username}</p>
              </CardHeader>

              <CardContent>
                <h3 className="font-bold mb-2">Symptoms:</h3>
                {lastPredictionSymptoms.map((s, i) => (
                  <p key={i} className="text-gray-300">
                    {s.label.replace(/_/g, " ")}
                  </p>
                ))}

                <h3 className="font-bold mt-6 mb-2">Diagnosis:</h3>
                <Badge className="bg-red-600 text-white px-3 py-1 text-sm">
                  {result}
                </Badge>
              </CardContent>

              <CardFooter className="flex gap-4">
                <Button
                  onClick={handleDownloadReceipt}
                  className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:scale-105 transition"
                >
                  Download Receipt
                </Button>

                <Button
                  onClick={() => {
                    setResult("")
                    setRecommendedTests([])
                  }}
                  className="flex-1 bg-gradient-to-r from-gray-600 to-gray-800 hover:scale-105 transition"
                >
                  Clear
                </Button>
              </CardFooter>
            </Card>

            {/* RECOMMENDED TESTS */}
            <Card className="bg-gray-900 border border-gray-700 text-white shadow-xl text-center">
              <CardHeader>
                <CardTitle>Recommended Tests</CardTitle>
              </CardHeader>

              <CardContent>
                {recommendedTests.map((test, index) => (
                  <p key={index} className="text-gray-300 mb-2">
                    • {test}
                  </p>
                ))}
              </CardContent>
            </Card>

          </div>
        )}
      </div>
    </>
  )
}
