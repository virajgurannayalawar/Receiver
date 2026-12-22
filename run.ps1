$services = @("backend", "frontend/my-react-app", "payment-gateway/frontend", "payment-gateway/backend")

foreach ($service in $services) {
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\$service'; npm run dev"
}