from __future__ import annotations

from typing import TypedDict


class CertificateItem(TypedDict):
    id: str
    code: str
    name: str
    provider: str
    level: str
    category: str
    official_url: str
    summary: str


CERTIFICATE_CATALOG: list[CertificateItem] = [
    {
        "id": "azure-fundamentals",
        "code": "AZ-900",
        "name": "Microsoft Certified: Azure Fundamentals",
        "provider": "Microsoft",
        "level": "Fundamentals",
        "category": "Cloud",
        "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/",
        "summary": "Entry-level cloud certification covering Azure services, pricing, governance, and workloads.",
    },
    {
        "id": "azure-administrator",
        "code": "AZ-104",
        "name": "Microsoft Certified: Azure Administrator Associate",
        "provider": "Microsoft",
        "level": "Associate",
        "category": "Cloud Operations",
        "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/",
        "summary": "Administration-focused Azure certification for identity, networking, storage, and compute operations.",
    },
    {
        "id": "azure-developer",
        "code": "AZ-204",
        "name": "Microsoft Certified: Azure Developer Associate",
        "provider": "Microsoft",
        "level": "Associate",
        "category": "Developer",
        "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-developer/",
        "summary": "Developer certification for building, deploying, and maintaining cloud applications on Azure.",
    },
    {
        "id": "azure-solutions-architect",
        "code": "AZ-305",
        "name": "Microsoft Certified: Azure Solutions Architect Expert",
        "provider": "Microsoft",
        "level": "Expert",
        "category": "Architecture",
        "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-solutions-architect/",
        "summary": "Expert-level architecture certification for designing resilient Azure solutions.",
    },
    {
        "id": "azure-data-engineer",
        "code": "DP-203",
        "name": "Microsoft Certified: Azure Data Engineer Associate",
        "provider": "Microsoft",
        "level": "Associate",
        "category": "Data",
        "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-data-engineer/",
        "summary": "Data engineering certification for integrating, transforming, and consolidating data systems on Azure.",
    },
    {
        "id": "power-bi-data-analyst",
        "code": "PL-300",
        "name": "Microsoft Certified: Power BI Data Analyst Associate",
        "provider": "Microsoft",
        "level": "Associate",
        "category": "Analytics",
        "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/power-bi-data-analyst-associate/",
        "summary": "Analytics certification for modeling, visualizing, and operationalizing insights with Power BI.",
    },
    {
        "id": "azure-ai-engineer",
        "code": "AI-102",
        "name": "Microsoft Certified: Azure AI Engineer Associate",
        "provider": "Microsoft",
        "level": "Associate",
        "category": "AI",
        "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-engineer/",
        "summary": "AI engineering certification for Azure AI solutions, knowledge mining, and conversational workloads.",
    },
    {
        "id": "identity-fundamentals",
        "code": "SC-900",
        "name": "Microsoft Certified: Security, Compliance, and Identity Fundamentals",
        "provider": "Microsoft",
        "level": "Fundamentals",
        "category": "Security",
        "official_url": "https://learn.microsoft.com/en-us/credentials/certifications/security-compliance-and-identity-fundamentals/",
        "summary": "Foundational security certification covering identity, compliance, and Zero Trust concepts.",
    },
    {
        "id": "aws-cloud-practitioner",
        "code": "CLF-C02",
        "name": "AWS Certified Cloud Practitioner",
        "provider": "AWS",
        "level": "Foundational",
        "category": "Cloud",
        "official_url": "https://aws.amazon.com/certification/certified-cloud-practitioner/",
        "summary": "Foundational AWS certification for cloud concepts, security, pricing, and shared responsibility.",
    },
    {
        "id": "aws-solutions-architect-associate",
        "code": "SAA-C03",
        "name": "AWS Certified Solutions Architect - Associate",
        "provider": "AWS",
        "level": "Associate",
        "category": "Architecture",
        "official_url": "https://aws.amazon.com/certification/certified-solutions-architect-associate/",
        "summary": "Associate-level architecture certification for designing highly available AWS workloads.",
    },
    {
        "id": "aws-developer-associate",
        "code": "DVA-C02",
        "name": "AWS Certified Developer - Associate",
        "provider": "AWS",
        "level": "Associate",
        "category": "Developer",
        "official_url": "https://aws.amazon.com/certification/certified-developer-associate/",
        "summary": "Developer certification for cloud-native development, deployment, and debugging on AWS.",
    },
    {
        "id": "aws-sysops-associate",
        "code": "SOA-C02",
        "name": "AWS Certified SysOps Administrator - Associate",
        "provider": "AWS",
        "level": "Associate",
        "category": "Cloud Operations",
        "official_url": "https://aws.amazon.com/certification/certified-sysops-admin-associate/",
        "summary": "Operations-focused AWS certification covering deployment, management, and observability.",
    },
    {
        "id": "aws-solutions-architect-professional",
        "code": "SAP-C02",
        "name": "AWS Certified Solutions Architect - Professional",
        "provider": "AWS",
        "level": "Professional",
        "category": "Architecture",
        "official_url": "https://aws.amazon.com/certification/certified-solutions-architect-professional/",
        "summary": "Professional certification for complex architecture design and enterprise AWS transformation.",
    },
    {
        "id": "aws-security-specialty",
        "code": "SCS-C02",
        "name": "AWS Certified Security - Specialty",
        "provider": "AWS",
        "level": "Specialty",
        "category": "Security",
        "official_url": "https://aws.amazon.com/certification/certified-security-specialty/",
        "summary": "Security-focused AWS specialty certification for detection, infrastructure protection, and governance.",
    },
    {
        "id": "gcp-cloud-digital-leader",
        "code": "CDL",
        "name": "Google Cloud Digital Leader",
        "provider": "Google Cloud",
        "level": "Foundational",
        "category": "Cloud",
        "official_url": "https://cloud.google.com/learn/certification/cloud-digital-leader",
        "summary": "Foundational Google Cloud certification for business and technical cloud concepts.",
    },
    {
        "id": "gcp-associate-cloud-engineer",
        "code": "ACE",
        "name": "Google Cloud Associate Cloud Engineer",
        "provider": "Google Cloud",
        "level": "Associate",
        "category": "Cloud Operations",
        "official_url": "https://cloud.google.com/learn/certification/cloud-engineer",
        "summary": "Associate certification for deploying applications, monitoring operations, and managing enterprise solutions.",
    },
    {
        "id": "gcp-professional-cloud-architect",
        "code": "PCA",
        "name": "Google Cloud Professional Cloud Architect",
        "provider": "Google Cloud",
        "level": "Professional",
        "category": "Architecture",
        "official_url": "https://cloud.google.com/learn/certification/cloud-architect",
        "summary": "Professional architecture certification for designing secure, scalable Google Cloud solutions.",
    },
    {
        "id": "gcp-professional-data-engineer",
        "code": "PDE",
        "name": "Google Cloud Professional Data Engineer",
        "provider": "Google Cloud",
        "level": "Professional",
        "category": "Data",
        "official_url": "https://cloud.google.com/learn/certification/data-engineer",
        "summary": "Professional certification for data processing systems, ML pipelines, and analytics workloads.",
    },
    {
        "id": "gcp-professional-cloud-developer",
        "code": "PCD",
        "name": "Google Cloud Professional Cloud Developer",
        "provider": "Google Cloud",
        "level": "Professional",
        "category": "Developer",
        "official_url": "https://cloud.google.com/learn/certification/cloud-developer",
        "summary": "Developer certification for building scalable, secure cloud applications on Google Cloud.",
    },
    {
        "id": "gcp-professional-machine-learning-engineer",
        "code": "PMLE",
        "name": "Google Cloud Professional Machine Learning Engineer",
        "provider": "Google Cloud",
        "level": "Professional",
        "category": "AI",
        "official_url": "https://cloud.google.com/learn/certification/machine-learning-engineer",
        "summary": "Professional ML certification for building and operationalizing machine learning systems.",
    },
    {
        "id": "snowpro-core",
        "code": "SCA-C01",
        "name": "SnowPro Core Certification",
        "provider": "Snowflake",
        "level": "Core",
        "category": "Data",
        "official_url": "https://learn.snowflake.com/en/certifications/snowpro-core/",
        "summary": "Core Snowflake certification for architecture, performance, and data platform fundamentals.",
    },
    {
        "id": "snowpro-advanced-architect",
        "code": "SPA-ARC",
        "name": "SnowPro Advanced: Architect",
        "provider": "Snowflake",
        "level": "Advanced",
        "category": "Architecture",
        "official_url": "https://learn.snowflake.com/en/certifications/snowpro-advanced-architect/",
        "summary": "Advanced architecture certification for enterprise Snowflake solution design.",
    },
    {
        "id": "snowpro-advanced-data-engineer",
        "code": "SPA-DE",
        "name": "SnowPro Advanced: Data Engineer",
        "provider": "Snowflake",
        "level": "Advanced",
        "category": "Data",
        "official_url": "https://learn.snowflake.com/en/certifications/snowpro-advanced-data-engineer/",
        "summary": "Advanced Snowflake data engineering certification for pipelines, transformation, and optimization.",
    },
    {
        "id": "snowpro-advanced-data-analyst",
        "code": "SPA-DA",
        "name": "SnowPro Advanced: Data Analyst",
        "provider": "Snowflake",
        "level": "Advanced",
        "category": "Analytics",
        "official_url": "https://learn.snowflake.com/en/certifications/snowpro-advanced-data-analyst/",
        "summary": "Advanced analytics certification for deriving insights and business value from Snowflake data.",
    },
    {
        "id": "databricks-data-engineer-associate",
        "code": "DB-DEA",
        "name": "Databricks Certified Data Engineer Associate",
        "provider": "Databricks",
        "level": "Associate",
        "category": "Data",
        "official_url": "https://www.databricks.com/learn/certification/data-engineer-associate",
        "summary": "Associate certification for building and maintaining ETL pipelines on the Databricks Lakehouse.",
    },
    {
        "id": "databricks-data-engineer-professional",
        "code": "DB-DEP",
        "name": "Databricks Certified Data Engineer Professional",
        "provider": "Databricks",
        "level": "Professional",
        "category": "Data",
        "official_url": "https://www.databricks.com/learn/certification/data-engineer-professional",
        "summary": "Professional certification for advanced Lakehouse engineering and production-scale data systems.",
    },
    {
        "id": "databricks-data-analyst-associate",
        "code": "DB-DAA",
        "name": "Databricks Certified Data Analyst Associate",
        "provider": "Databricks",
        "level": "Associate",
        "category": "Analytics",
        "official_url": "https://www.databricks.com/learn/certification/data-analyst-associate",
        "summary": "Associate certification for analytics, SQL, and BI workflows on Databricks.",
    },
    {
        "id": "databricks-generative-ai-engineer-associate",
        "code": "DB-GAIA",
        "name": "Databricks Certified Generative AI Engineer Associate",
        "provider": "Databricks",
        "level": "Associate",
        "category": "AI",
        "official_url": "https://www.databricks.com/learn/certification/generative-ai-engineer-associate",
        "summary": "Generative AI certification for building RAG and LLM-powered applications on the Lakehouse.",
    },
    {
        "id": "salesforce-administrator",
        "code": "SF-ADM",
        "name": "Salesforce Certified Administrator",
        "provider": "Salesforce",
        "level": "Associate",
        "category": "CRM",
        "official_url": "https://trailhead.salesforce.com/en/credentials/administratoroverview/",
        "summary": "Administration certification for Salesforce platform configuration, security, and automation.",
    },
    {
        "id": "salesforce-platform-app-builder",
        "code": "SF-PAB",
        "name": "Salesforce Certified Platform App Builder",
        "provider": "Salesforce",
        "level": "Associate",
        "category": "Developer",
        "official_url": "https://trailhead.salesforce.com/en/credentials/platformappbuilderoverview/",
        "summary": "App builder certification for declarative development and platform customization in Salesforce.",
    },
    {
        "id": "salesforce-platform-developer-i",
        "code": "SF-PDI",
        "name": "Salesforce Certified Platform Developer I",
        "provider": "Salesforce",
        "level": "Associate",
        "category": "Developer",
        "official_url": "https://trailhead.salesforce.com/en/credentials/platformdeveloperioverview/",
        "summary": "Developer certification focused on Apex, Lightning, and Salesforce application development.",
    },
    {
        "id": "python-institute-pcep",
        "code": "PCEP",
        "name": "Certified Entry-Level Python Programmer",
        "provider": "Python Institute",
        "level": "Entry",
        "category": "Python",
        "official_url": "https://pythoninstitute.org/pcep",
        "summary": "Entry-level Python certification covering programming fundamentals, syntax, data types, and control flow.",
    },
    {
        "id": "python-institute-pcap",
        "code": "PCAP",
        "name": "Certified Associate Python Programmer",
        "provider": "Python Institute",
        "level": "Associate",
        "category": "Python",
        "official_url": "https://pythoninstitute.org/pcap",
        "summary": "Associate-level Python certification covering modules, OOP, exceptions, packages, and intermediate programming techniques.",
    },
    {
        "id": "python-institute-pcpp1",
        "code": "PCPP1",
        "name": "Certified Professional Python Programmer Level 1",
        "provider": "Python Institute",
        "level": "Professional",
        "category": "Python",
        "official_url": "https://pythoninstitute.org/pcpp1",
        "summary": "Professional certification for advanced Python programming, object-oriented design, networking, and application development.",
    },
    {
        "id": "python-institute-pced",
        "code": "PCED",
        "name": "Certified Entry-Level Data Analyst with Python",
        "provider": "Python Institute",
        "level": "Entry",
        "category": "Data",
        "official_url": "https://pythoninstitute.org/pced",
        "summary": "Entry-level data analytics certification focused on Python-based analysis fundamentals and practical data skills.",
    },
    {
        "id": "python-institute-pcat",
        "code": "PCAT",
        "name": "Certified Associate Tester with Python",
        "provider": "Python Institute",
        "level": "Associate",
        "category": "Testing",
        "official_url": "https://pythoninstitute.org/pcat",
        "summary": "Python testing certification focused on software testing principles, unit testing, TDD, and QA automation practices.",
    },
    {
        "id": "comptia-a-plus",
        "code": "CompTIA A+",
        "name": "CompTIA A+",
        "provider": "CompTIA",
        "level": "Core",
        "category": "Infrastructure",
        "official_url": "https://www.comptia.org/certifications/a",
        "summary": "Foundational IT certification covering devices, troubleshooting, networking, and support basics.",
    },
    {
        "id": "comptia-network-plus",
        "code": "CompTIA Network+",
        "name": "CompTIA Network+",
        "provider": "CompTIA",
        "level": "Core",
        "category": "Networking",
        "official_url": "https://www.comptia.org/certifications/network",
        "summary": "Networking certification covering implementation, operations, security, and troubleshooting.",
    },
    {
        "id": "comptia-security-plus",
        "code": "CompTIA Security+",
        "name": "CompTIA Security+",
        "provider": "CompTIA",
        "level": "Core",
        "category": "Security",
        "official_url": "https://www.comptia.org/certifications/security",
        "summary": "Baseline cybersecurity certification for risk management, architecture, operations, and incident response.",
    },
    {
        "id": "comptia-cloud-plus",
        "code": "CompTIA Cloud+",
        "name": "CompTIA Cloud+",
        "provider": "CompTIA",
        "level": "Specialty",
        "category": "Cloud Operations",
        "official_url": "https://www.comptia.org/certifications/cloud",
        "summary": "Cloud operations certification for deployment, security, automation, and troubleshooting.",
    },
    {
        "id": "comptia-data-plus",
        "code": "CompTIA Data+",
        "name": "CompTIA Data+",
        "provider": "CompTIA",
        "level": "Specialty",
        "category": "Data",
        "official_url": "https://www.comptia.org/certifications/data",
        "summary": "Data analytics certification focused on mining, manipulation, visualization, and governance.",
    },
    {
        "id": "comptia-cysa-plus",
        "code": "CompTIA CySA+",
        "name": "CompTIA CySA+",
        "provider": "CompTIA",
        "level": "Analyst",
        "category": "Security",
        "official_url": "https://www.comptia.org/certifications/cybersecurity-analyst",
        "summary": "Cybersecurity analyst certification for threat detection, analysis, and response operations.",
    },
    {
        "id": "comptia-pentest-plus",
        "code": "CompTIA PenTest+",
        "name": "CompTIA PenTest+",
        "provider": "CompTIA",
        "level": "Analyst",
        "category": "Security",
        "official_url": "https://www.comptia.org/certifications/pentest",
        "summary": "Penetration testing certification for assessment, exploitation, reporting, and remediation workflows.",
    },
]


def default_certificate_voucher_limit(item: CertificateItem) -> int:
    if item["provider"] == "Python Institute":
        return {
            "PCEP": 50,
            "PCAP": 20,
            "PCPP1": 12,
            "PCED": 25,
            "PCAT": 18,
        }.get(item["code"], 15)
    if item["level"] in {"Foundational", "Fundamentals", "Entry", "Core"}:
        return 40
    if item["level"] in {"Associate", "Analyst"}:
        return 24
    if item["level"] in {"Professional", "Expert", "Advanced", "Specialty"}:
        return 12
    return 20


def default_certificate_vendor(item: CertificateItem) -> str:
    if item["provider"] == "Python Institute":
        return "Python Institute / OpenEDG"
    if item["provider"] in {"Microsoft", "AWS", "Google Cloud", "Snowflake", "Databricks"}:
        return f"{item['provider']} Certification"
    return item["provider"]


def default_certificate_face_value(item: CertificateItem) -> float:
    if item["provider"] == "Python Institute":
        return 4200 if item["code"] == "PCEP" else 7200 if item["code"] == "PCAP" else 9800
    if item["level"] in {"Foundational", "Fundamentals", "Entry", "Core"}:
        return 6500
    if item["level"] in {"Associate", "Analyst"}:
        return 12000
    if item["level"] in {"Professional", "Expert", "Advanced", "Specialty"}:
        return 18000
    return 10000


def get_certificate_catalog() -> list[CertificateItem]:
    return sorted(CERTIFICATE_CATALOG, key=lambda item: (item["provider"], item["name"]))


def list_certificates(*, provider: str | None = None, search: str | None = None) -> list[CertificateItem]:
    items = get_certificate_catalog()
    if provider:
        items = [item for item in items if item["provider"].lower() == provider.lower()]
    if search:
        needle = search.lower()
        items = [
            item
            for item in items
            if needle in item["name"].lower()
            or needle in item["code"].lower()
            or needle in item["provider"].lower()
            or needle in item["category"].lower()
        ]
    return items
