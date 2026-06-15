# GitOps Deployment Pipeline

A production-grade GitOps CI/CD pipeline using **ArgoCD**, **AWS EKS**, **Helm**, **GitHub Actions**, **Terraform**, **Prometheus**, and **Grafana**.

## Architecture

```
GitHub Push → GitHub Actions (Test → Build → Push ECR → Update Helm Tag)
                                                              ↓
                                                    ArgoCD detects git change
                                                              ↓
                                              Deploys to EKS (dev/staging/prod)
                                                              ↓
                                              Prometheus + Grafana monitoring
```

## Project Structure

```
gitops-pipeline/
├── app/
│   ├── src/               # React frontend
│   ├── server.js          # Node.js backend
│   ├── package.json       # Frontend deps
│   └── package-backend.json
├── helm/
│   ├── Chart.yaml
│   ├── values.yaml        # dev defaults
│   ├── values-staging.yaml
│   ├── values-prod.yaml
│   └── templates/
│       ├── deployment.yaml
│       ├── service.yaml
│       └── ingress.yaml
├── argocd/
│   ├── application-dev.yaml
│   ├── application-staging.yaml
│   └── application-prod.yaml
├── terraform/
│   ├── main.tf            # VPC, EKS, ECR, IAM
│   ├── variables.tf
│   └── outputs.tf
├── monitoring/
│   ├── prometheus/prometheus.yml
│   └── grafana/dashboard.json
├── .github/workflows/
│   └── ci-cd.yml
└── Dockerfile
```

---

## Step-by-Step Setup

### Prerequisites

Install these tools first:
```bash
# AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip && sudo ./aws/install

# Terraform
brew install terraform        # Mac
# or: https://developer.hashicorp.com/terraform/downloads

# kubectl
brew install kubectl

# Helm
brew install helm

# ArgoCD CLI
brew install argocd
```

---

### Step 1 — Configure AWS CLI

```bash
aws configure
# Enter: AWS Access Key ID, Secret Key, region (us-east-1), output (json)
```

---

### Step 2 — Push to GitHub

```bash
# In this project folder:
git init
git add .
git commit -m "initial: gitops pipeline setup"

# Create repo on GitHub named: gitops-pipeline
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/gitops-pipeline.git
git branch -M main
git push -u origin main
```

---

### Step 3 — Provision AWS Infrastructure with Terraform

```bash
cd terraform

# Replace placeholders first:
# In variables.tf → set your github_org to your GitHub username
# In main.tf → set your terraform state S3 bucket name (or remove backend block for local state)

terraform init
terraform plan
terraform apply
# Type "yes" when prompted

# Save these outputs — you'll need them:
terraform output cluster_name          # e.g. gitops-app-cluster
terraform output ecr_repository_url   # e.g. 123456789.dkr.ecr.us-east-1.amazonaws.com/gitops-app-app
terraform output github_actions_role_arn
```

---

### Step 4 — Update Placeholders in Code

```bash
# In helm/values.yaml — replace YOUR_AWS_ACCOUNT_ID:
sed -i "s/YOUR_AWS_ACCOUNT_ID/$(aws sts get-caller-identity --query Account --output text)/" helm/values.yaml

# In argocd/*.yaml — replace YOUR_GITHUB_USERNAME:
sed -i "s/YOUR_GITHUB_USERNAME/your-actual-username/g" argocd/application-dev.yaml
sed -i "s/YOUR_GITHUB_USERNAME/your-actual-username/g" argocd/application-staging.yaml
sed -i "s/YOUR_GITHUB_USERNAME/your-actual-username/g" argocd/application-prod.yaml
```

---

### Step 5 — Connect kubectl to EKS

```bash
aws eks update-kubeconfig \
  --region us-east-1 \
  --name gitops-app-cluster

# Verify:
kubectl get nodes
```

---

### Step 6 — Install ArgoCD on EKS

```bash
kubectl create namespace argocd

kubectl apply -n argocd \
  -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml

# Wait for ArgoCD pods to be ready:
kubectl wait --for=condition=Ready pods --all -n argocd --timeout=120s

# Get initial admin password:
kubectl -n argocd get secret argocd-initial-admin-secret \
  -o jsonpath="{.data.password}" | base64 -d && echo

# Port-forward to access ArgoCD UI:
kubectl port-forward svc/argocd-server -n argocd 8080:443
# Open: https://localhost:8080  (admin / password from above)
```

---

### Step 7 — Register ArgoCD Applications

```bash
# Apply all three environment apps:
kubectl apply -f argocd/application-dev.yaml
kubectl apply -f argocd/application-staging.yaml
kubectl apply -f argocd/application-prod.yaml

# Check sync status:
argocd app list
```

---

### Step 8 — Add GitHub Secrets

Go to your GitHub repo → Settings → Secrets and variables → Actions → New secret:

| Secret Name     | Value                                      |
|-----------------|--------------------------------------------|
| `AWS_ROLE_ARN`  | ARN from `terraform output github_actions_role_arn` |

---

### Step 9 — Trigger the Pipeline

```bash
# Make any small change, commit and push:
git add .
git commit -m "feat: trigger first pipeline run"
git push origin main
```

Go to GitHub → Actions tab → watch the pipeline run:
1. **Test** — runs tests
2. **Build** — builds Docker image, pushes to ECR
3. **Update Helm** — bumps image tag in values.yaml, commits back to git
4. **ArgoCD** — detects the git change, syncs to EKS automatically

---

### Step 10 — Install Monitoring (Prometheus + Grafana)

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# Install Prometheus
helm install prometheus prometheus-community/prometheus \
  -f monitoring/prometheus/prometheus.yml \
  --namespace monitoring --create-namespace

# Install Grafana
helm install grafana grafana/grafana \
  --namespace monitoring \
  --set adminPassword=admin123

# Access Grafana:
kubectl port-forward svc/grafana 3000:80 -n monitoring
# Open: http://localhost:3000  (admin / admin123)
# Import dashboard from monitoring/grafana/dashboard.json
```

---

### Step 11 — Verify Everything is Running

```bash
# Check all pods across environments:
kubectl get pods -n dev
kubectl get pods -n staging
kubectl get pods -n prod

# Check ArgoCD sync status:
argocd app list

# Check app health endpoint (after port-forward):
kubectl port-forward svc/gitops-app-dev-svc 3001:80 -n dev
curl http://localhost:3001/api/health
```

---


---

## Cleanup (to avoid AWS charges)

```bash
kubectl delete -f argocd/
cd terraform && terraform destroy
```
