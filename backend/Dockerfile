# Builds the Spring Boot backend into a small image that Render (or any Docker host) can run.
# Two stages: the first has the full JDK + Maven to compile, the second only has
# a Java runtime and the finished jar, so the final image is much smaller.

# --- stage 1: build the jar ---
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
# copy only the build files first and download dependencies; Docker caches this
# step, so later builds skip it unless pom.xml changes
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN ./mvnw -B -q dependency:go-offline
COPY src src
RUN ./mvnw -B -q package -DskipTests

# --- stage 2: run it ---
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
# use application-prod.properties (Postgres, secure cookie, no H2 console)
ENV SPRING_PROFILES_ACTIVE=prod
EXPOSE 8080
# the free host has 512 MB of memory: cap the heap and use the lightest garbage collector
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=60", "-XX:+UseSerialGC", "-jar", "app.jar"]
