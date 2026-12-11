# Email Notification Audit and RCA

## A. Executive Summary

The repository has career email templates and a Nodemailer service, but the original application workflow did not call the email service. Career application submission and status transitions now send notifications, and the SMTP service has configuration validation, transport timeouts, connection pooling, text alternatives, HTML escaping, PDF attachment handling, and server-controlled recipients.

The implementation is not yet production ready: real SMTP credentials were not available, no live SMTP transmission was performed, and no customer-enquiry submission endpoint or enquiry persistence workflow exists in this repository.

## B. Confirmed Defects and RCA

| ID | Severity | Affected code | Root cause | Impact | Resolution |
|---|---|---|---|---|---|
| EM-01 | Critical | CareerApplyService.createCareerApply | The email service was never invoked after application persistence | Applicants and internal staff received no notifications | Integrated applicant and internal notification after database success |
| EM-02 | Critical | CareerApplyService.updateCareerApply | Status transitions did not invoke status templates | Shortlist/review/rejection applicants received no updates | Added status email dispatch for approved status transitions |
| EM-03 | High | email.service.ts | Missing env validation, no transport timeout, and no text alternative | Silent misconfiguration and poor reliability | Added required env validation, STARTTLS settings, timeouts, pool limits, and text bodies |
| EM-04 | High | Email templates | Dynamic applicant and position values were unescaped | Stored or submitted HTML could alter email content | Added HTML escaping for dynamic values |
| EM-05 | High | UploadController/upload.resume | Public resume upload trusts MIME metadata and has no magic-byte validation | Arbitrary or mislabeled files can be uploaded | Existing PDF MIME and 10 MB checks remain; magic-byte validation and spam/rate controls are still required |
| EM-06 | High | app.ts | CORS is unrestricted (`origin: true`) | Public API abuse can originate from any browser origin | Configure explicit production origins |
| EM-07 | Medium | email.service.ts | No live SMTP test or provider verification | SMTP acceptance cannot be confirmed | Controlled live test still required with approved credentials |
| EM-08 | Medium | Repository routes | No customer-enquiry submission workflow is present; `/contact` manages company contact details | Customer enquiries cannot be emailed | Add a dedicated endpoint and persistence/queue design before declaring enquiry support complete |

## C. Architecture

Career application flow:

1. `careerApplyService.createCareerApply` validates the payload.
2. `CareerApplyDao.createCareerApply` atomically checks availability and duplicates, then creates the record.
3. The service fetches the career post details.
4. The email service sends the applicant acknowledgement and internal notification.
5. Database success is preserved if email delivery fails; email failure is logged separately.
6. Status updates call the status template after a valid transition.

Resume flow:

1. The public upload endpoint validates file presence, `resumes` folder, PDF MIME, and 10 MB limit.
2. The file is uploaded to Firebase Storage and a URL/path is stored on the application.
3. The internal email attempts to fetch an HTTPS PDF or download a Firebase storage path and attach it.

## D. File Changes

- `src/common/email/email.service.ts`: SMTP configuration, timeouts, verification, text alternatives, HTML escaping, and career notifications.
- `src/common/email/html.utils.ts`: Shared HTML escaping helper.
- `src/common/email/templates/baseEmailTemplate.ts`: Escaped template shell values.
- `src/common/email/templates/careerApplicationReceivedTemplate.ts`: Escaped dynamic career values.
- `src/common/email/templates/careerApplicationStatusTemplate.ts`: Escaped status and applicant values.
- `src/service/careerApply.service.ts`: Integrated received/status email dispatch without rolling back application persistence.
- `src/controller/career-apply.controller.ts`: Returns the created application in the 201 response.
- `src/persistance/typings/career.typings.ts`: Exposes optional `_id` for application references.
- `src/service/careerApply.service.test.ts`: Added persistence and notification integration plus template escaping tests.
- `.env.example`: Documents required deployment variables.

## E. Environment Configuration

Required:

- `SMTP_HOST=smtp.gmail.com`
- `SMTP_PORT=587`
- `SMTP_SECURE=false`
- `SMTP_USER=info@muthammalengineering.com`
- `SMTP_PASSWORD=<Google Workspace App Password>`
- `SMTP_FROM_EMAIL=info@muthammalengineering.com`
- `SMTP_NOTIFICATION_EMAIL=info@muthammalengineering.com`
- `SUPPORT_EMAIL=careers@muthammalengineering.com`
- `CLIENT_URL=<production website URL>`

The SMTP password must remain in deployment secrets and never in source control or API responses.

## F. Testing

Executed:

- `npm run build`: passed.
- `npm test`: 2 focused tests passed.

Not executed:

- Live Gmail SMTP authentication and delivery.
- Real resume attachment delivery.
- Google Workspace spam/filter verification.
- End-to-end browser submission and duplicate submission testing.

## G. Production Deployment Checklist

- Configure all SMTP variables in production secrets.
- Use a Google Workspace app password and confirm the account policy permits it.
- Configure `SMTP_NOTIFICATION_EMAIL` explicitly.
- Run `verifyEmailConnection` in a controlled deployment check before production traffic.
- Configure explicit CORS origins.
- Add resume PDF magic-byte validation and public submission rate limiting.
- Add delivery monitoring or a queue if retries are required.
- Create and test a dedicated customer-enquiry endpoint if enquiry email is required.

## H. Final Readiness

**Not Production Ready.** The confirmed missing application/status integration has been corrected and the build/tests pass, but SMTP credentials and live provider tests are unavailable, and customer-enquiry email functionality does not exist as a repository workflow.
