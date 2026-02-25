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
    { label: "high_fever", value: "high_fever" },
    { label: "teeth_problem", value: "dental_issue" },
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

    const escapeHtml = (value: string) =>
      value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;")

    const patientName = user?.username ? escapeHtml(user.username) : ""
    const safeReceiptId = escapeHtml(receiptId)
    const safeTime = escapeHtml(currentTime)
    const safeDiagnosis = escapeHtml(result)

    const symptomsHtml = lastPredictionSymptoms
      .map((s) => `<li>${escapeHtml(s.label.replace(/_/g, " "))}</li>`)
      .join("")

    const testsHtml = recommendedTests
      .map((t) => `<li>${escapeHtml(t)}</li>`)
      .join("")

    const receiptHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Medical Report - ${safeReceiptId}</title>
    <style>
      :root { --ink:#111827; --muted:#6b7280; --line:#e5e7eb; --brand:#2563eb; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Arial, Helvetica, sans-serif; color: var(--ink); background: #f3f4f6; }
      .page { max-width: 900px; margin: 24px auto; background: #fff; border: 1px solid var(--line); }
      .header { padding: 18px 22px; border-bottom: 2px solid var(--brand); display:flex; align-items:flex-start; justify-content:space-between; gap:16px; }
      .lab { line-height: 1.2; }
      .lab h1 { margin: 0; font-size: 22px; letter-spacing: .4px; }
      .lab .sub { margin-top: 4px; color: var(--muted); font-size: 12px; }
      .contact { text-align: right; color: var(--muted); font-size: 12px; }
      .content { padding: 18px 22px; }
      .grid { display:grid; grid-template-columns: 1fr 1fr; gap: 12px 18px; }
      .kv { padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; }
      .k { color: var(--muted); font-size: 12px; }
      .v { margin-top: 4px; font-weight: 600; }
      h2 { margin: 18px 0 8px; font-size: 16px; }
      ul { margin: 6px 0 0; padding-left: 18px; }
      .footer { padding: 18px 22px; border-top: 1px solid var(--line); display:flex; justify-content:space-between; align-items:flex-end; gap:16px; }
      .note { color: var(--muted); font-size: 12px; }
      .stamp {
        width: 170px;
        height: 120px;
        border: 3px solid #16a34a;
        border-radius: 12px;
        color: #16a34a;
        display:flex;
        align-items:center;
        justify-content:center;
        text-align:center;
        font-weight: 800;
        transform: rotate(-8deg);
        opacity: .95;
      }
      .stamp small { display:block; font-weight:700; margin-top:6px; }
      @media print {
        body { background:#fff; }
        .page { margin: 0; border: none; }
      }
    </style>
  </head>
  <body>
    <div class="page">
      <div class="header">
        <div class="lab">
          <h1>DRLOGY PATHOLOGY LAB</h1>
          <div class="sub">Accurate | Caring | Instant</div>
        </div>
        <div class="contact">
          <div>Phone: 0123456789 / 0912345678</div>
          <div>Email: drlogypathlab@drlogy.com</div>
          <div>www.drlogy.com</div>
        </div>
      </div>

      <div class="content">
        <div class="grid">
          <div class="kv"><div class="k">Report / Receipt ID</div><div class="v">${safeReceiptId}</div></div>
          <div class="kv"><div class="k">Date &amp; Time</div><div class="v">${safeTime}</div></div>
          <div class="kv"><div class="k">Patient</div><div class="v">${patientName}</div></div>
          <div class="kv"><div class="k">Type</div><div class="v">Disease Prediction Report</div></div>
        </div>

        <h2>Symptoms</h2>
        <ul>${symptomsHtml}</ul>

        <h2>Diagnosis</h2>
        <div class="kv"><div class="v" style="color:#b91c1c">${safeDiagnosis}</div></div>

        <h2>Recommended Tests</h2>
        <ul>${testsHtml}</ul>
      </div>

      <div class="footer">
        <div class="note">
          This is a computer generated report for reference only.<br />
          Please consult a doctor for medical advice.
        </div>
        <div class="stamp">
          LAB STAMP
          <small>DRLOGY PATHOLOGY LAB</small>
        </div>
      </div>
    </div>
  </body>
</html>`

    const blob = new Blob([receiptHtml], { type: "text/html" })
    const url = URL.createObjectURL(blob)

    const a = document.createElement("a")
    a.href = url
    a.download = `report-${receiptId}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)

    URL.revokeObjectURL(url)

    toast.success("Report downloaded successfully")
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
