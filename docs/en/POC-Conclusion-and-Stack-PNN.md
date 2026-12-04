[Français](../fr/Conclusion-des-POC-et-stack-PNN.md) · **English**

> History page: the conclusion of the 2023 POCs and the choice of the stack,
> as written then (translated from French). It brings together the "POC:
> Conclusion & Stack PNN" and "PNN Stack" pages of the old wiki; the epilogue
> at the bottom says what the stack became.

**Comparison: "PostgreSQL, Nest.js, Nuxt.js" stack vs. "MERN" and "MEVN" stacks**

**"PostgreSQL, Nest.js, Nuxt.js" stack:**

**Strengths:**

1. **Robust database management:** PostgreSQL is a powerful relational
   database, known for its ACID compliance and its support of complex
   queries. It offers a high level of data integrity and reliability.

2. **Scalability and performance:** PostgreSQL's ability to handle large data
   sets and complex transactions makes it a favourite for applications with
   high performance needs.

3. **Solid backend architecture with Nest.js:** Nest.js, a Node.js framework,
   offers a robust architecture that encourages good practices and
   modularity in back-end development. It gives a well-defined structure for
   handling HTTP requests.

4. **SSR and a better user experience with Nuxt.js:** Nuxt.js makes server
   side rendering (SSR) easy and offers a fast and smooth user experience
   thanks to its server-side pre-rendering and its efficient route
   management.

**"MERN" and "MEVN" stacks:**

**Strengths:**

1. **MongoDB and Express.js (for MEVN):** offer a flexible and efficient
   approach to database management, ideal for modern applications.

2. **React.js (for MERN) and Vue.js (for MEVN):** offer reactive and
   efficient front-end libraries to build interactive user interfaces.

**Why "PostgreSQL, Nest.js, Nuxt.js" may be preferable:**

1. **PostgreSQL's ACID compliance:** for applications that need maximum data
   integrity and reliability, PostgreSQL offers a robust database solution.

2. **Modular structure and good practices with Nest.js:** Nest.js encourages
   a clean and modular architecture, favouring maintainable and scalable
   development.

3. **Better user experience thanks to Nuxt.js:** the server-side
   pre-rendering and route management of Nuxt.js give a smooth and fast user
   experience.

In conclusion, the "PostgreSQL, Nest.js, Nuxt.js" stack may be preferable
because of PostgreSQL's robust database management, the solid backend
architecture of Nest.js and the better user experience of Nuxt.js. However,
the choice of a stack depends on the specific needs of each project and on
the preferences of the development team.

**From the "PNN Stack" page:** this page repeated the four strengths of the
PNN stack above and added a fifth one:

5. **Accessibility**: using tools such as Lighthouse and ESLint to quickly
   identify and add the accessibility solutions for people with
   disabilities.

## Epilogue (2026)

The 2023 choice held, while evolving:

| 2023 | 2026 |
| --- | --- |
| PostgreSQL | still there, for auth and the linked accounts (one instance, two databases) |
| Nest.js | NestJS 12 as ES modules, one microservice per domain |
| Nuxt.js, server-side rendering | Nuxt 4, **pre-rendered** site served by nginx, and embedded in the mobile app |
| — | **MongoDB**, from the MERN and MEVN stacks, has stored the flows since the start of the project |
| — | **NATS** and JetStream connect the services (see [Project architecture](Project-architecture.md)) |

The actual stack is therefore "PNN + MongoDB + NATS". The weaknesses
attributed to MongoDB (learning curve) were hardly felt: it only stores one
kind of document, the flow, whose shape varies from one step to another.
