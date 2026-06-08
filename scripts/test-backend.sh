#!/bin/bash
# Backend System Integrity Test Script
BASE_URL="http://127.0.0.1:3000"
PASS=0
FAIL=0
RESULTS=""

test_endpoint() {
  local name="$1"
  local method="$2"
  local url="$3"
  local data="$4"
  local headers="$5"
  local expect_status="$6"
  
  if [ "$method" = "GET" ]; then
    RESPONSE=$(curl -s --max-time 10 -w "\n%{http_code}" -H "Content-Type: application/json" $headers "$url")
  else
    RESPONSE=$(curl -s --max-time 10 -w "\n%{http_code}" -X "$method" -H "Content-Type: application/json" $headers -d "$data" "$url")
  fi
  
  HTTP_CODE=$(echo "$RESPONSE" | tail -1)
  BODY=$(echo "$RESPONSE" | sed '$d')
  
  if [ "$HTTP_CODE" = "$expect_status" ]; then
    PASS=$((PASS + 1))
    RESULTS="$RESULTS\n[PASS] $name (HTTP $HTTP_CODE)"
  else
    FAIL=$((FAIL + 1))
    RESULTS="$RESULTS\n[FAIL] $name (Expected $expect_status, Got $HTTP_CODE)"
    RESULTS="$RESULTS\n       Body: $BODY"
  fi
  
  echo "$BODY"
}

echo "=========================================="
echo "  SIMENG Backend System Integrity Check"
echo "=========================================="
echo ""

# 1. Health Check
echo "--- 1. Health Check ---"
BODY=$(test_endpoint "Health Check" "GET" "$BASE_URL/api/health" "" "" "200")
echo "$BODY"
echo ""

# 2. Register
echo "--- 2. Register New User ---"
TIMESTAMP=$(date +%s)
REG_EMAIL="integrity_test_${TIMESTAMP}@test.com"
BODY=$(test_endpoint "Register" "POST" "$BASE_URL/api/auth/register" "{\"email\":\"$REG_EMAIL\",\"password\":\"test123456\",\"name\":\"IntegrityTest\"}" "" "200")
echo "$BODY"
MEMBER_CODE=$(echo "$BODY" | grep -o '"memberCode":"[^"]*"' | cut -d'"' -f4)
echo "MemberCode: $MEMBER_CODE"
echo ""

# 3. Login
echo "--- 3. Login ---"
BODY=$(test_endpoint "Login" "POST" "$BASE_URL/api/auth/login" "{\"email\":\"$REG_EMAIL\",\"password\":\"test123456\"}" "" "200")
echo "$BODY"
TOKEN=$(echo "$BODY" | grep -o '"sessionToken":"[^"]*"' | cut -d'"' -f4)
USER_ID=$(echo "$BODY" | grep -o '"id":[0-9]*' | head -1 | cut -d: -f2)
echo "Token length: ${#TOKEN}"
echo "User ID: $USER_ID"
echo ""

# 4. Get Me (with token)
echo "--- 4. Get /api/auth/me ---"
BODY=$(test_endpoint "Get Me (Auth)" "GET" "$BASE_URL/api/auth/me" "" "-H \"Authorization: Bearer $TOKEN\"" "200")
echo "$BODY"
echo ""

# 5. Get Me (without token - should fail)
echo "--- 5. Get /api/auth/me (no token) ---"
BODY=$(test_endpoint "Get Me (No Auth)" "GET" "$BASE_URL/api/auth/me" "" "" "401")
echo "$BODY"
echo ""

# 6. tRPC updateProfile
echo "--- 6. tRPC updateProfile ---"
BODY=$(test_endpoint "Update Profile" "POST" "$BASE_URL/api/trpc/auth.updateProfile" "{\"json\":{\"userId\":$USER_ID,\"name\":\"Updated Name\",\"phone\":\"0987654321\"}}" "-H \"Authorization: Bearer $TOKEN\"" "200")
echo "$BODY"
echo ""

# 7. tRPC getProfile
echo "--- 7. tRPC getProfile ---"
ENCODED_INPUT=$(python3 -c "import urllib.parse; print(urllib.parse.quote('{\"json\":{\"userId\":$USER_ID}}'))")
BODY=$(test_endpoint "Get Profile" "GET" "$BASE_URL/api/trpc/auth.getProfile?input=$ENCODED_INPUT" "" "-H \"Authorization: Bearer $TOKEN\"" "200")
echo "$BODY"
echo ""

# 8. tRPC products.featured
echo "--- 8. tRPC products.featured ---"
BODY=$(test_endpoint "Products Featured" "GET" "$BASE_URL/api/trpc/products.featured" "" "" "200")
echo "$BODY"
echo ""

# 9. tRPC products.categories
echo "--- 9. tRPC products.categories ---"
BODY=$(test_endpoint "Products Categories" "GET" "$BASE_URL/api/trpc/products.categories" "" "" "200")
echo "$BODY"
echo ""

# 10. tRPC products.search
echo "--- 10. tRPC products.search ---"
SEARCH_INPUT=$(python3 -c "import urllib.parse; print(urllib.parse.quote('{\"json\":{\"query\":\"\",\"page\":1,\"limit\":5}}'))")
BODY=$(test_endpoint "Products Search" "GET" "$BASE_URL/api/trpc/products.search?input=$SEARCH_INPUT" "" "" "200")
echo "$BODY"
echo ""

# 11. tRPC orders.list
echo "--- 11. tRPC orders.list ---"
ORDERS_INPUT=$(python3 -c "import urllib.parse; print(urllib.parse.quote('{\"json\":{\"page\":1,\"limit\":5}}'))")
BODY=$(test_endpoint "Orders List" "GET" "$BASE_URL/api/trpc/orders.list?input=$ORDERS_INPUT" "" "-H \"Authorization: Bearer $TOKEN\"" "200")
echo "$BODY"
echo ""

# 12. tRPC addresses.list
echo "--- 12. tRPC addresses.list ---"
ADDR_INPUT=$(python3 -c "import urllib.parse; print(urllib.parse.quote('{\"json\":{\"userId\":$USER_ID}}'))")
BODY=$(test_endpoint "Addresses List" "GET" "$BASE_URL/api/trpc/addresses.list?input=$ADDR_INPUT" "" "-H \"Authorization: Bearer $TOKEN\"" "200")
echo "$BODY"
echo ""

# 13. Logout
echo "--- 13. Logout ---"
BODY=$(test_endpoint "Logout" "POST" "$BASE_URL/api/auth/logout" "" "" "200")
echo "$BODY"
echo ""

# 14. Register duplicate email (should fail)
echo "--- 14. Register Duplicate Email ---"
BODY=$(test_endpoint "Register Duplicate" "POST" "$BASE_URL/api/auth/register" "{\"email\":\"$REG_EMAIL\",\"password\":\"test123456\",\"name\":\"Dup\"}" "" "400")
echo "$BODY"
echo ""

# 15. Login wrong password (should fail)
echo "--- 15. Login Wrong Password ---"
BODY=$(test_endpoint "Login Wrong PW" "POST" "$BASE_URL/api/auth/login" "{\"email\":\"$REG_EMAIL\",\"password\":\"wrongpassword\"}" "" "400")
echo "$BODY"
echo ""

echo "=========================================="
echo "  RESULTS SUMMARY"
echo "=========================================="
echo -e "$RESULTS"
echo ""
echo "PASSED: $PASS"
echo "FAILED: $FAIL"
echo "TOTAL:  $((PASS + FAIL))"
echo "=========================================="
