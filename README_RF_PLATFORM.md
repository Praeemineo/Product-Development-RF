# RF Inventory Management Platform

Config-driven RF transaction framework for SAP S/4HANA Integration

## Architecture

### Technology Stack
- **Frontend:** SAP UI5 (Fiori freestyle)
- **Backend:** Node.js + Express
- **Database:** PostgreSQL
- **Platform:** SAP BTP
- **Integration:** SAP Cloud Connector + Cloud SDK

### Components
1. **RF Engine (Backend)** - Dynamic screen generation and business logic
2. **Generic UI5 App** - Config-driven UI renderer
3. **PostgreSQL Database** - Configuration and runtime data
4. **S/4HANA Adapter** - Integration with SAP backend systems

## Features

### Phase-1 Deliverables
- ✅ 4 Inventory Transactions (GR-101, GR-501, GI-201, Transfer-311)
- ✅ Dynamic screen generation from database configuration
- ✅ Add/remove fields without code changes or redeployment
- ✅ Fiori-style UI with function key navigation (F2, F3, F4, F7, F8)
- ✅ Scanner input support (keyboard mode)
- ✅ Session management and context handling
- ✅ Configuration Admin UI
- ✅ Basic authentication with role mapping
- ✅ S/4HANA adapter with mock responses

## Database Schema

### Core Tables
1. **RF_PROCESS_MASTER** - Process definitions
2. **RF_SCREEN_MASTER** - Screen configurations
3. **RF_FIELD_MASTER** - Field definitions
4. **RF_SCREEN_FIELD_MAP** - Field-to-screen mappings
5. **RF_FLOW_RULES** - Navigation flow rules
6. **RF_CONTEXT** - Runtime session data
7. **RF_API_CONFIG** - S/4HANA API configurations
8. **RF_USERS** - User authentication

## Installation

### Local Development

1. **Install Dependencies**
```bash
cd backend
yarn install

cd ../frontend
yarn install
```

2. **Setup PostgreSQL Database**
```bash
cd backend
node database/init-schema.js
node database/seed-data.js
```

3. **Start Backend**
```bash
cd backend
yarn start
```

4. **Start Frontend**
```bash
cd frontend
yarn start
```

### BTP Deployment

1. **Build MTA Archive**
```bash
mbt build
```

2. **Deploy to BTP**
```bash
cf deploy mta_archives/rf-platform_1.0.0.mtar
```

3. **Configure Destination**
   - Name: `S4HANA_SYSTEM_DESTINATION`
   - Type: HTTP
   - URL: Your S/4HANA system URL
   - Authentication: BasicAuthentication or OAuth2

4. **Assign Roles**
   - `RF_Platform_Admin` - For administrators
   - `RF_Platform_User` - For RF users

## Configuration

### Environment Variables

**Backend (.env)**
```
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=rf_platform
PG_USER=postgres
PG_PASSWORD=postgres
PORT=8001
S4HANA_DESTINATION=S4HANA_SYSTEM_DESTINATION
```

### Default Users

| Username | Password | Role |
|----------|----------|------|
| admin    | admin123 | ADMIN |
| rfuser   | user123  | USER |

## Usage

### Dynamic Field Configuration

**Add a field to a screen (No code change required):**

```sql
INSERT INTO rf_screen_field_map 
  (screen_id, field_id, sequence, mandatory, active)
VALUES 
  ('GR101_SCREEN4', 'BATCH', 3, false, true);
```

**Remove a field from a screen:**

```sql
UPDATE rf_screen_field_map 
SET active = false 
WHERE screen_id = 'GR101_SCREEN4' AND field_id = 'BATCH';
```

### API Endpoints

**RF Engine APIs:**
- `POST /api/rf/startProcess` - Start RF process
- `POST /api/rf/submitScreen` - Submit screen input
- `POST /api/rf/postTransaction` - Post to S/4HANA
- `GET /api/rf/processes` - List active processes

**Admin APIs:**
- `GET /api/admin/processes` - Get all processes
- `GET /api/admin/fields` - Get all fields
- `GET /api/admin/screens/:screenId/fields` - Get field mappings
- `POST /api/admin/screens/:screenId/fields` - Add field to screen
- `DELETE /api/admin/screens/:screenId/fields/:fieldId` - Remove field

**Auth APIs:**
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

## Function Keys

- **F2** - Clear fields
- **F3** - Back/Previous screen
- **F4** - Next/Submit
- **F7** - Focus scan field
- **F8** - Exit/Logout

## RF Device Support

### Tested Devices
- Zebra TC21/TC26 (Enterprise Browser)
- Honeywell CT40/CT60 (Browser)
- Desktop browsers (Chrome, Edge, Safari)

### Scanner Configuration
- Scanner operates in keyboard wedge mode
- No custom SDK required for Phase-1
- Auto-focus on scan fields
- Enter key triggers submission

## S/4HANA Integration

### Connection Setup
1. Configure SAP Cloud Connector
2. Setup Destination in BTP Cockpit
3. Update `RF_API_CONFIG` table with API endpoints

### Supported Movement Types
- **101** - GR against Purchase Order
- **501** - GR without Purchase Order
- **201** - GI to Cost Center
- **311** - Stock Transfer between Storage Locations

### BAPI Used
- `BAPI_GOODSMVT_CREATE` - All inventory movements

## Testing

### Manual Testing
1. Login with `admin` / `admin123`
2. Select a transaction (e.g., GR against PO)
3. Fill in the required fields
4. Navigate using F4 or Next button
5. Review and confirm on final screen
6. Check material document number in result

### Admin Configuration Testing
1. Login as admin
2. Click "Configuration Admin"
3. Navigate to "Field Mapping" tab
4. Select a screen
5. Add or remove fields
6. Verify changes reflect immediately in RF screens

## Troubleshooting

### Database Connection Issues
```bash
# Check PostgreSQL service
pg_isready -h localhost -p 5432

# Verify connection in .env file
echo $PG_HOST $PG_PORT $PG_DATABASE
```

### Backend Not Starting
```bash
# Check logs
tail -f /var/log/supervisor/backend.err.log

# Restart backend
sudo supervisorctl restart backend
```

### UI5 App Not Loading
```bash
# Check if index.html is accessible
curl http://localhost:8001/index.html

# Verify OpenUI5 CDN is accessible
curl https://sdk.openui5.org/resources/sap-ui-core.js
```

## Future Enhancements (Phase-2)

- 🚀 AI-powered field suggestions
- 🚀 Predictive analytics for inventory
- 🚀 OCR for label scanning
- 🚀 Voice-based RF operations
- 🚀 Offline mode with sync
- 🚀 Advanced validation rules engine
- 🚀 Multi-language support

## Support

For issues or questions:
- Technical: support@rfplatform.com
- Documentation: https://rfplatform.com/docs

## License

Proprietary - RF Platform v1.0

---

**Built with SAP UI5, Node.js, and PostgreSQL**
**Deployed on SAP BTP**
