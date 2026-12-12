# Milestone 2 implementation
_Exported on 12/12/2026 at 14:49:37 GMT+5:30 from Grok Build (3.33.23)_

---

**User**

i have completed the documentation and milestone 1 implementation and now your work is to complete milestone 2 . 

start form agents.md read all the docs including assessment pdf and pick one task at a time complte it and commit and push using conventions.md and i will review your task and if i find any issue i will fix it in a seperate commit fix.

so follow the docs complete the milestone 2 task by task, if you have any question stop and ask

---

**Grok Build**

I'll start from the project docs and the assessment, then take milestone 2 one task at a time. First I'm reading the requirements, the frontend task list, and the commit conventions.

Milestone 2 starts at the app shell. I’m checking the assessment and that the backend milestone is finished before I write that first task.

Backend tasks are all closed, so milestone 2 starts with the app shell. I’ll install the frontend toolchain first, then add the passing runner test.

The runner test passes and the production build succeeds. I’ll commit that shell, then add the failing Sign in test.

The Sign in test fails because that screen is missing. I’ll add the header, the page look, and the Sign in heading so it can pass.

Task 01 is on `main`. Next is register: I’ll add the failing tests, then the form that makes them pass.

The register tests fail because `/register` has no form. I’ll add that form, the register request, and the sign-in notice.

Register is on `main`. Next I’ll add the failing sign-in and session tests.

The session tests fail because sign-in, protected routes, and logout are missing. I’ll add those next.

Logout itself is fine. The test was counting the events request as a logout call, so I’ll assert that logout adds no request of its own.

---
