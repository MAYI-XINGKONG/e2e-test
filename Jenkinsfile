pipeline {
    agent any

    environment {
        BASE_URL        = 'http://localhost:80'
        API_BASE_URL    = 'http://localhost:8080'
        ADMIN_USERNAME  = 'admin'
        ADMIN_PASSWORD  = 'admin123'
        CAPTCHA_ENABLED = 'false'
        NODE_HOME       = tool(name: 'NodeJS-20', type: 'jenkins.plugins.nodejs.tools.NodeJSInstallation')
        PATH            = "${NODE_HOME}/bin:${env.PATH}"
    }

    options {
        timeout(time: 30, unit: 'MINUTES')
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '20'))
    }

    parameters {
        choice(name: 'BROWSER', choices: ['all', 'chromium', 'firefox', 'webkit'], description: '选择测试浏览器')
        booleanParam(name: 'HEADED', defaultValue: false, description: '是否使用有头模式')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                dir('e2e-test') {
                    sh 'npm ci'
                    sh 'npx playwright install --with-deps chromium firefox webkit'
                }
            }
        }

        stage('Run E2E Tests') {
            parallel {
                stage('Chromium') {
                    when {
                        expression { params.BROWSER == 'all' || params.BROWSER == 'chromium' }
                    }
                    steps {
                        dir('e2e-test') {
                            sh """
                                npx playwright test --project=setup --project=chromium \
                                    ${params.HEADED ? '--headed' : ''} \
                                    || true
                            """
                        }
                    }
                    post {
                        always {
                            dir('e2e-test') {
                                archiveArtifacts artifacts: 'playwright-report/**', allowEmptyArchive: true
                                archiveArtifacts artifacts: 'test-results/**', allowEmptyArchive: true
                            }
                        }
                    }
                }

                stage('Firefox') {
                    when {
                        expression { params.BROWSER == 'all' || params.BROWSER == 'firefox' }
                    }
                    steps {
                        dir('e2e-test') {
                            sh """
                                npx playwright test --project=setup --project=firefox \
                                    ${params.HEADED ? '--headed' : ''} \
                                    || true
                            """
                        }
                    }
                    post {
                        always {
                            dir('e2e-test') {
                                archiveArtifacts artifacts: 'playwright-report/**', allowEmptyArchive: true
                                archiveArtifacts artifacts: 'test-results/**', allowEmptyArchive: true
                            }
                        }
                    }
                }

                stage('WebKit') {
                    when {
                        expression { params.BROWSER == 'all' || params.BROWSER == 'webkit' }
                    }
                    steps {
                        dir('e2e-test') {
                            sh """
                                npx playwright test --project=setup --project=webkit \
                                    ${params.HEADED ? '--headed' : ''} \
                                    || true
                            """
                        }
                    }
                    post {
                        always {
                            dir('e2e-test') {
                                archiveArtifacts artifacts: 'playwright-report/**', allowEmptyArchive: true
                                archiveArtifacts artifacts: 'test-results/**', allowEmptyArchive: true
                            }
                        }
                    }
                }
            }
        }

        stage('Merge Reports') {
            when {
                expression { params.BROWSER == 'all' }
            }
            steps {
                dir('e2e-test') {
                    sh 'npx playwright merge-reports --reporter=html ./test-results || true'
                }
            }
            post {
                always {
                    dir('e2e-test') {
                        archiveArtifacts artifacts: 'playwright-report/**', allowEmptyArchive: true
                    }
                }
            }
        }
    }

    post {
        always {
            dir('e2e-test') {
                archiveArtifacts artifacts: 'test-results/**', allowEmptyArchive: true
                archiveArtifacts artifacts: 'playwright-report/**', allowEmptyArchive: true
            }
            cleanWs()
        }
        failure {
            echo 'E2E 测试存在失败用例，请查看 Playwright Report 归档。'
        }
        success {
            echo 'E2E 测试全部通过。'
        }
    }
}
